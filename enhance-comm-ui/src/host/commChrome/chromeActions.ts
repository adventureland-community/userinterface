import { gateObservedBagOpen } from "../bagOpenGate";
import {
  centerOnObservedCamera,
  clearObserverCameraAnchor,
  isFollowCamera,
  lockCamera,
  setFollowCamera,
  snapCameraAfterObserve,
  subscribeFollowCamera,
  subscribeFreeCamera,
  syncLockFromMapAfterObserveClear,
} from "../cameraPan";
import {
  closeInventory,
  isInventoryOpen,
  openInventory,
} from "../inventory";
import { panelActuallyOpen } from "../../lib/panelActuallyOpen";
import { syncMailBadge } from "../mail/mailUnread";
import { openMail } from "../mail/mailSession";
import { openMarket } from "../market";
import { showTravelMenuDialog } from "../../ui/chrome/travelMenuDialog";
import { openBank } from "../bank";
import { openChat, syncChatBadge } from "../chat";
import { activeTheme } from "../../themes";
import { clearObserveFollowSticky } from "./observeFollowHost";

/**
 * Leave observe mode: reconnect as pure spectator on the current server.
 * Stock observe_character(same name) only emits o:home — it does not clear watching.
 * Never assign window.character (Bag borrow must stay sync-only).
 */
export function clearObserve(): void {
  clearObserveFollowSticky();
  clearObserverCameraAnchor();
  lockCamera();
  if (typeof window.init_socket !== "function") return;
  // Destroy+reconnect without secret → welcome has no data.character → observing stays null.
  window.init_socket({});
  // After reconnect stock may leave map.real_* on the old watch; re-sync lock.
  window.setTimeout(() => {
    syncLockFromMapAfterObserveClear();
  }, 0);
}

/**
 * Current realm key (`SR_EUI`, …) from `X.servers` + `server_region` /
 * `server_identifier`. Empty when not connected / unknown.
 */
export function currentServerKey(): string {
  const region = window.server_region;
  const ident = window.server_identifier;
  if (!region || !ident) return "";
  const servers = (window.X && window.X.servers) || [];
  for (let i = 0; i < servers.length; i++) {
    const s = servers[i];
    if (s.region === region && s.name === ident) {
      return s.key != null ? String(s.key) : "";
    }
  }
  return "";
}

/** True when `char.server` matches the realm we're currently on. */
export function isCharOnCurrentServer(char: { server?: string }): boolean {
  const key = currentServerKey();
  if (!key || char.server == null || char.server === "") return true;
  return String(char.server) === key;
}

/** Human label for a roster/server key (`SR_EUI` → `EU I`). */
export function formatServerKeyLabel(serverKey: string): string {
  const key = String(serverKey || "");
  if (!key) return "";
  if (typeof window.server_to_ui === "function") {
    const ui = window.server_to_ui(key);
    if (ui) return String(ui);
  }
  const servers = (window.X && window.X.servers) || [];
  for (let i = 0; i < servers.length; i++) {
    const s = servers[i];
    if (s.key != null && String(s.key) === key) {
      return String(s.region) + " " + String(s.name);
    }
  }
  return key;
}

function connectObserveWithSecret(ch: {
  secret?: string;
  server?: string | null;
}): boolean {
  if (!ch.secret || ch.server == null) return false;
  const servers = (window.X && window.X.servers) || [];
  for (let j = 0; j < servers.length; j++) {
    const server = servers[j];
    if (server.key != null && String(server.key) === String(ch.server)) {
      if (!server.address) return false;
      (window as any).server_address = server.address;
      (window as any).server_path = server.path;
      if (typeof window.init_socket !== "function") return false;
      window.init_socket({ secret: ch.secret });
      return true;
    }
  }
  return false;
}

/**
 * Switch to the character's realm (if needed) then observe — mirrors stock
 * `observe_character` (`server_address`/`path` + `init_socket({secret})`).
 * Unlike `toggleObserve`, never clears an existing watch on the same name
 * (needed to follow a character after they `change_server`).
 *
 * When the roster says they are on another realm, always force
 * address/path + init_socket — stock observe_character(same name) only
 * emits o:home and would leave Comm stuck on the old server.
 */
export function observeCharacter(name: string): boolean {
  const n = String(name || "");
  if (!n) return false;

  const chars = (window.X && window.X.characters) || [];
  let ch: (typeof chars)[number] | null = null;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i].name === n) {
      ch = chars[i];
      break;
    }
  }

  const mustHop = !!(ch && !isCharOnCurrentServer(ch));
  if (!mustHop && typeof window.observe_character === "function") {
    const ok = window.observe_character(n);
    if (ok !== false) {
      // Stock o:home / same-realm observe — frame them (map-edge dead zone
      // used to leave the camera inset so they sat in a corner).
      snapCameraAfterObserve();
      return true;
    }
  }

  if (!ch) return false;
  const connected = connectObserveWithSecret(ch);
  if (connected) snapCameraAfterObserve();
  return connected;
}

/**
 * Switch to the character's realm (if needed) then observe — mirrors stock
 * `observe_character` (`server_address`/`path` + `init_socket({secret})`).
 * Clicking the active chip again clears watch (deselect).
 */
export function toggleObserve(name: string): void {
  const n = String(name || "");
  if (!n) return;
  const obs = window.observing;
  const chars = (window.X && window.X.characters) || [];
  let ch: (typeof chars)[number] | null = null;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i].name === n) {
      ch = chars[i];
      break;
    }
  }
  if (obs && obs.name === n) {
    // Still "watching" locally but roster says they left this realm — follow.
    if (ch && !isCharOnCurrentServer(ch)) {
      observeCharacter(n);
      return;
    }
    clearObserve();
    return;
  }
  observeCharacter(n);
}

function onCenterClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  centerOnObservedCamera();
}

function onFollowClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  setFollowCamera(!isFollowCamera());
  syncFollowPressed();
}

function syncFollowPressed(): void {
  const btn = document.querySelector(
    '.ecu-btn[data-ecu-tour="btn-follow"]',
  ) as HTMLButtonElement | null;
  if (!btn) return;
  const following = isFollowCamera();
  btn.classList.toggle("is-on", following);
  btn.setAttribute("aria-pressed", following ? "true" : "false");
  btn.title = following
    ? "Following — eases to center near the edge; tap to free camera"
    : "Follow observed — eases them to center when near the screen edge";
}

let followChromeBound = false;

function ensureFollowChromeSync(): void {
  if (followChromeBound) return;
  followChromeBound = true;
  const sync = () => syncFollowPressed();
  subscribeFollowCamera(sync);
  subscribeFreeCamera(sync);
}

let bagClickLockUntil = 0;

function onBagClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  if (!gateObservedBagOpen()) return;
  // One gesture → one open/close. Raw toggleInventory via draw_trigger could
  // queue twice (sync + click) and blink-close the bag.
  const now = Date.now();
  if (now < bagClickLockUntil) return;
  bagClickLockUntil = now + 280;
  // Stuck open: inventory flag true but grid gone — clear then ensure-open.
  if (isInventoryOpen() && !panelActuallyOpen("bag")) {
    closeInventory();
    openInventory();
    return;
  }
  if (isInventoryOpen()) {
    closeInventory();
    return;
  }
  openInventory();
}

function onCommandClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  if (typeof window.show_commander === "function") {
    window.show_commander();
  }
}

function onChatClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  openChat({ toggle: true });
}

function onMailClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  const t = ev.target as HTMLElement | null;
  const onBadge = !!(t && t.closest && t.closest("[data-ecu-mail-badge]"));
  if (onBadge) {
    openMail({ focusNewestUnread: true });
    return;
  }
  openMail({ toggle: true });
}

function onMarketClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  openMarket({ toggle: true });
}

function onBankClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  openBank({ toggle: true });
}

function onTravelClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  showTravelMenuDialog();
}

/**
 * Same three-way landing as adventure.land/docs — Game Guide / CODE Docs /
 * Other Systems — via stock render_* helpers when the client kit is present.
 */
export function openDocsMenu(): void {
  const showModal = window.show_modal;
  if (
    typeof showModal !== "function" ||
    typeof window.render_guide !== "function" ||
    typeof window.render_code_docs !== "function" ||
    typeof window.render_others !== "function"
  ) {
    window.open("/docs", "_blank", "noopener,noreferrer");
    return;
  }
  const html =
    "<div style='width:360px;text-align:center'>" +
    "<div class='gamebutton' style='display:block;margin-bottom:4px' onclick='pcs();hide_modal();render_guide()'>" +
    "<span style='color:#69BE86'>[G]</span> Game Guide</div>" +
    "<div class='gamebutton' style='display:block;margin-bottom:4px' onclick='pcs();hide_modal();render_code_docs()'>" +
    "<span style='color:#D8C14F'>[C]</span> CODE Docs</div>" +
    "<div class='gamebutton' style='display:block;margin-bottom:4px' onclick='pcs();hide_modal();render_others()'>" +
    "<span style='color:#58A1B0'>[O]</span> Other Systems</div>" +
    "</div>";
  showModal(html, { wrap: false, hideinbackground: true, url: "/docs" });
}

function onDocsClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  openDocsMenu();
}

/**
 * Stock /comm bottom link (`<a href="/mainframe">MAINFRAME</a>` beside TOGGLE).
 * Opens the Mainframe product page — not the old cyberland `render_mainframe`
 * terminal (map quirk on `main`).
 */
export function openMainframe(): void {
  if (typeof window === "undefined" || !window.location) return;
  if (typeof window.location.assign === "function") {
    window.location.assign("/mainframe");
    return;
  }
  window.location.href = "/mainframe";
}

function onMainframeClick(ev: Event): void {
  ev.preventDefault();
  ev.stopPropagation();
  openMainframe();
}

type ActionKind =
  | "center"
  | "follow"
  | "bag"
  | "command"
  | "chat"
  | "mail"
  | "market"
  | "bank"
  | "travel"
  | "docs"
  | "mainframe";

/** Compact SVG icons for Center / Follow / Bag / Chat / Command / Mail / Docs. */
const ACTION_ICONS: Record<ActionKind, string> = {
  center:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
  follow:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 19c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19.5 5.5a8 8 0 0 0-11.5-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7.2 5.2L8 3.5M7.2 5.2L5.4 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  bag: '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 8h12l1 12H5L6 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  command:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 9l3 3-3 3M12 15h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/></svg>',
  chat: '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5h16v11H8l-4 4V5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="M8 9h8M8 13h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
  mail: '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 7 9-7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  market:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16l-1 12H5L4 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="M9 7V5a3 3 0 0 1 6 0v2M8 11h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
  bank: '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="10" width="18" height="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 10V7a6 6 0 0 1 12 0v3M12 14v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
  travel:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="16 8 14 14 8 16 10 10 16 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/></svg>',
  docs: '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4h8l4 4v12H5V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="M13 4v4h4M8 12h8M8 16h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
  mainframe:
    '<svg class="ecu-btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 8h10M7 12h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/><path d="M6 20h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
};

export function buildActionsEl(): HTMLElement {
  const actions = document.createElement("div");
  actions.className = "ecu-actions";
  actions.setAttribute("data-ecu-actions", "1");
  // a theme change rebuilds the tray with that theme's icons
  actions.setAttribute("data-ecu-icons", activeTheme().id);
  actions.setAttribute("data-ecu-tour", "chrome-actions");

  const mk = (
    kind: ActionKind,
    label: string,
    title: string,
    onClick: (ev: Event) => void,
  ) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ecu-btn ecu-btn-icon-only";
    btn.title = title;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("data-ecu-tour", "btn-" + kind);
    if (kind === "mail") btn.setAttribute("data-ecu-mail", "1");
    if (kind === "chat") btn.setAttribute("data-ecu-chat", "1");
    btn.innerHTML = activeTheme().actionIcons?.[kind] ?? ACTION_ICONS[kind];
    if (kind === "mail") {
      const badge = document.createElement("span");
      badge.className = "ecu-mail-badge";
      badge.hidden = true;
      badge.setAttribute("data-ecu-mail-badge", "1");
      btn.appendChild(badge);
    }
    if (kind === "chat") {
      const badge = document.createElement("span");
      badge.className = "ecu-chat-badge";
      badge.hidden = true;
      badge.setAttribute("data-ecu-chat-badge", "1");
      btn.appendChild(badge);
    }
    btn.addEventListener("click", onClick);
    return btn;
  };

  actions.append(
    mk("center", "Center", "Center on observed character", onCenterClick),
    mk(
      "follow",
      "Follow",
      "Follow observed — eases to center when near the screen edge",
      onFollowClick,
    ),
    mk(
      "travel",
      "Travel",
      "Travel & Control — Town, Stop, Doors, Maps, NPCs, Monsters",
      onTravelClick,
    ),
    mk("bag", "Bag", "Observed inventory", onBagClick),
    mk("chat", "Chat", "Server chat — send as observed character", onChatClick),
    mk("mail", "Mail", "Account mail", onMailClick),
    mk("market", "Market", "Buy and sell across merchants", onMarketClick),
    mk("bank", "Bank", "Account bank — search packs and stacks", onBankClick),
    mk(
      "command",
      "Command",
      "Send a command to the observed character",
      onCommandClick,
    ),
    mk("docs", "Docs", "Adventure.land docs — guide, CODE, systems", onDocsClick),
    mk(
      "mainframe",
      "Mainframe",
      "Open Mainframe — run saved CODE in isolated machines",
      onMainframeClick,
    ),
  );
  ensureFollowChromeSync();
  return actions;
}

function syncActionTourAttrs(actions: HTMLElement): void {
  const map: Record<string, string> = {
    Center: "btn-center",
    Follow: "btn-follow",
    Travel: "btn-travel",
    Bag: "btn-bag",
    Chat: "btn-chat",
    Mail: "btn-mail",
    Market: "btn-market",
    Bank: "btn-bank",
    Command: "btn-command",
    Docs: "btn-docs",
    Mainframe: "btn-mainframe",
  };
  const buttons = actions.querySelectorAll(".ecu-btn");
  for (let i = 0; i < buttons.length; i++) {
    const btn = buttons[i] as HTMLElement;
    const label = (btn.getAttribute("aria-label") || "").trim();
    const tourId = map[label];
    // Runs every 100ms tick: skip no-op writes (they still fire observers).
    if (tourId && btn.getAttribute("data-ecu-tour") !== tourId) {
      btn.setAttribute("data-ecu-tour", tourId);
    }
  }
}

export { syncMailBadge } from "../mail/mailUnread";
export { syncChatBadge } from "../chat";

export function syncActionsEnabled(): void {
  const watching = !!(window.observing && window.observing.name);
  const actions = document.querySelector(".ecu-actions") as HTMLElement | null;
  if (!actions) return;
  syncActionTourAttrs(actions);
  syncMailBadge();
  syncChatBadge();
  const buttons = actions.querySelectorAll(".ecu-btn");
  for (let i = 0; i < buttons.length; i++) {
    const btn = buttons[i] as HTMLButtonElement;
    const label = (
      btn.getAttribute("aria-label") ||
      btn.textContent ||
      ""
    ).trim();
    // Bag/Command/Center/Follow need an observed character; Chat/Mail work
    // logged-in (Chat send still requires observe).
    const needsObs =
      label === "Center" ||
      label === "Follow" ||
      label === "Bag" ||
      label === "Command";
    if (needsObs) {
      btn.disabled = !watching;
      btn.classList.toggle("is-disabled", !watching);
    }
  }
  syncFollowPressed();
}

export function ensureChromeShell(): void {
  const bottom = document.getElementById("bottom");
  if (!bottom) return;

  // Always keep stock observeui out of the way (game may .show() it).
  const observe = document.getElementById("observeui");
  if (observe) {
    observe.classList.add("hidden");
    observe.style.display = "none";
  }

  // Already on the stacked layout: [actions] over [chips | server].
  const existingStack = bottom.querySelector(
    ".ecu-chrome-stack",
  ) as HTMLElement | null;
  if (existingStack) {
    const chromeEl = existingStack.querySelector(
      ".ecu-chrome",
    ) as HTMLElement | null;
    const charsEl = bottom.querySelector(
      ".charactersuic",
    ) as HTMLElement | null;
    const serversEl =
      (bottom.querySelector(".serversuic") as HTMLElement | null) ||
      (bottom.querySelector(".serversui") as HTMLElement | null);
    if (chromeEl && charsEl && !chromeEl.contains(charsEl)) {
      chromeEl.insertBefore(charsEl, chromeEl.firstChild);
    }
    if (chromeEl && serversEl && !chromeEl.contains(serversEl)) {
      chromeEl.append(serversEl);
    }
    if (charsEl) charsEl.setAttribute("data-ecu-tour", "character-ui");
    if (serversEl) serversEl.setAttribute("data-ecu-tour", "server-picker");
    // Actions must sit above the strip, never inside it.
    let actionsEl: HTMLElement | null = null;
    for (let i = 0; i < existingStack.children.length; i++) {
      const child = existingStack.children[i] as HTMLElement;
      if (child.classList && child.classList.contains("ecu-actions")) {
        actionsEl = child;
        break;
      }
    }
    const nestedActions = chromeEl
      ? (chromeEl.querySelector(".ecu-actions") as HTMLElement | null)
      : null;
    if (nestedActions) nestedActions.remove();
    if (!actionsEl) {
      actionsEl = buildActionsEl();
      existingStack.insertBefore(actionsEl, existingStack.firstChild);
    } else if (
      !actionsEl.querySelector(".ecu-btn-icon-only") ||
      !actionsEl.querySelector('[data-ecu-tour="btn-chat"]') ||
      !actionsEl.querySelector('[data-ecu-tour="btn-docs"]') ||
      !actionsEl.querySelector('[data-ecu-tour="btn-mainframe"]') ||
      !actionsEl.querySelector('[data-ecu-tour="btn-bank"]') ||
      !actionsEl.querySelector('[data-ecu-tour="btn-travel"]') ||
      actionsEl.getAttribute("data-ecu-icons") !== activeTheme().id
    ) {
      const next = buildActionsEl();
      actionsEl.replaceWith(next);
      actionsEl = next;
    }
    syncActionsEnabled();
    return;
  }

  const chars = bottom.querySelector(".charactersuic") as HTMLElement | null;
  const servers =
    (bottom.querySelector(".serversuic") as HTMLElement | null) ||
    (bottom.querySelector(".serversui") as HTMLElement | null);

  // Tear down legacy single-row chrome (actions were inlined in the strip).
  const legacyChrome = bottom.querySelector(".ecu-chrome");
  const legacyActions = bottom.querySelector(".ecu-actions");

  const stack = document.createElement("div");
  stack.className = "ecu-chrome-stack";

  const chrome = document.createElement("div");
  chrome.className = "ecu-chrome";

  // Primary strip: character chips | server▾ (actions live in the bar above).
  if (chars) {
    chars.classList.remove("hidden");
    chars.style.display = "flex";
    chars.setAttribute("data-ecu-tour", "character-ui");
    chrome.append(chars);
  }

  if (servers) {
    servers.classList.remove("hidden");
    servers.style.display = "flex";
    servers.setAttribute("data-ecu-tour", "server-picker");
    if (chars) {
      const sep = document.createElement("div");
      sep.className = "ecu-strip-sep";
      sep.setAttribute("aria-hidden", "true");
      chrome.append(sep);
    }
    chrome.append(servers);
  }

  if (legacyChrome) legacyChrome.remove();
  if (legacyActions) legacyActions.remove();

  stack.append(buildActionsEl(), chrome);
  bottom.insertBefore(stack, bottom.firstChild);
  syncActionsEnabled();
}
