import {
  currentServerKey,
  ensureChromeShell,
  isCharOnCurrentServer,
  observeCharacter,
  syncActionsEnabled,
} from "./chromeActions";
import { findEntityById, getObserving } from "../al";
import { activeTheme } from "../../themes";
import type { TRosterCharacter } from "../../themes/types";
import { e, getReactDOM } from "../react";
import { syncObserveFollow } from "./observeFollowHost";
import { esc } from "./types";

let rcCache = "-1";
let rcListCache = "-1";

/** Invalidate chip render cache (e.g. when observing changes). */
export function invalidateCharacterCache(): void {
  rcCache = "-1";
}

/** Rebuild the chips from scratch — a theme change swaps their markup. */
export function rebuildCharactersHud(): void {
  rcListCache = "-1";
  invalidateCharacterCache();
  renderCharactersHud();
}

/** Changes only when the chips would look different. */
export function characterListKey(serverKey: string, chars: any[]): string {
  return JSON.stringify([
    serverKey,
    chars
      // `online` is the time since login, so it differs in every roster refresh.
      .filter((c) => c.online)
      .map((c) => [c.name, c.level, c.type, c.server, c.rip, c.skin, c.cx]),
  ]);
}

/** Themed chips: a React root inside each stock-wired button. */
let themedChips: {
  root: any;
  button: HTMLElement;
  character: TRosterCharacter;
}[] = [];
let themedCount = 0;

function mountThemedChips(characters: TRosterCharacter[]): void {
  for (const chip of themedChips) chip.root.unmount();
  themedChips = [];
  themedCount = characters.length;
  if (!themedCount) return;
  const buttons = document.querySelectorAll<HTMLElement>(
    ".charactersuic .ecu-char",
  );
  for (let i = 0; i < buttons.length; i++) {
    themedChips.push({
      root: getReactDOM().createRoot(buttons[i]),
      button: buttons[i],
      // Every strip on the page lists the same characters.
      character: characters[i % themedCount],
    });
  }
  syncThemedChips();
}

/** Live bars; the roster itself carries no HP. */
export function syncThemedChips(): void {
  const CharacterHud = activeTheme().CharacterHud;
  if (!CharacterHud) return;
  const observing = window.observing;
  const isWatched = (name: string) => !!observing && observing.name === name;
  // The squad rotates until the watched one leads: A B C D, watching C, is C D A B.
  const lead = Math.max(
    0,
    themedChips.findIndex(({ character }) => isWatched(character.name)) %
      themedCount,
  );
  for (let i = 0; i < themedChips.length; i++) {
    const { root, button, character } = themedChips[i];
    const isFocused = isWatched(character.name);
    const place = ((i % themedCount) - lead + themedCount) % themedCount;
    button.style.order = String(place);
    root.render(
      e(CharacterHud, {
        character,
        // `window.observing` is the welcome snapshot: its HP never changes.
        entity: isFocused ? getObserving() : findEntityById(character.name),
        isFocused,
        isFirst: place === 0,
        isLast: place === themedCount - 1,
      }),
    );
  }
}

export function renderCharactersHud(): void {
  ensureChromeShell();
  // Roster server keys may change without an observe/server tick — follow hops.
  syncObserveFollow(Date.now(), { currentServerKey, observeCharacter });
  const chars = (window.X && window.X.characters) || [];
  const curKey = currentServerKey();
  const listKey = characterListKey(curKey, chars);
  const obsName = window.observing && window.observing.name;
  const key = listKey + "obs:" + (obsName || "");
  if (key === rcCache) {
    syncActionsEnabled();
    return;
  }

  const root = document.querySelector(".charactersuic") as HTMLElement | null;
  if (
    root &&
    listKey === rcListCache &&
    root.querySelectorAll(".ecu-char").length
  ) {
    rcCache = key;
    const nodes = root.querySelectorAll(".ecu-char");
    for (let i = 0; i < nodes.length; i++) {
      const onclick = nodes[i].getAttribute("onclick") || "";
      const m =
        onclick.match(/__ecuToggleObserve\("([^"]+)"\)/) ||
        onclick.match(/observe_character\)?\("([^"]+)"\)/);
      const fullName = m ? m[1] : "";
      const active = !!(obsName && obsName === fullName);
      nodes[i].classList.toggle("is-active", active);
      const prevTitle = nodes[i].getAttribute("title") || "";
      const baseTitle = prevTitle.replace(
        /\s*·\s*Click again to stop observing$/,
        "",
      );
      nodes[i].setAttribute(
        "title",
        active ? baseTitle + " · Click again to stop observing" : baseTitle,
      );
    }
    syncActionsEnabled();
    return;
  }

  rcCache = key;
  rcListCache = listKey;

  let html = "";
  const themed = !!activeTheme().CharacterHud;
  const characters: TRosterCharacter[] = [];
  const spriteFn = window.sprite;
  const serverUi = window.server_to_ui;
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (!char.online) continue;
    const active = !!(obsName && obsName === char.name);
    const serverLabel =
      typeof serverUi === "function"
        ? serverUi(char.server)
        : String(char.server || "");
    const offServer = !isCharOnCurrentServer(char) && !!serverLabel;
    // Show fuller names; chip max-width handles overflow.
    const shortName =
      char.name.length <= 16 ? char.name : char.name.substr(0, 15) + "…";
    const spriteHtml =
      typeof spriteFn === "function"
        ? spriteFn(char.skin || "", { cx: char.cx, rip: char.rip })
        : "";
    const title =
      esc(char.name) +
      " · Lv." +
      esc(String(char.level ?? "")) +
      " · " +
      esc(serverLabel) +
      (active ? " · Click again to stop observing" : "") +
      (offServer && !active ? " · Click to switch server & observe" : "") +
      (offServer && active ? " · Following — click to reconnect if stuck" : "");
    html +=
      "<button type='button' class='ecu-char" +
      (active ? " is-active" : "") +
      (offServer ? " is-off-server" : "") +
      "' title='" +
      title +
      "' onclick='if(window.bc&&bc(this)) return; (window.__ecuToggleObserve||observe_character)(\"" +
      esc(char.name) +
      "\");'>";
    if (themed) {
      characters.push({
        name: char.name,
        level: char.level,
        ctype: char.type,
        skin: char.skin,
        cx: char.cx,
        rip: char.rip,
        server: serverLabel,
        isOnOtherServer: offServer,
      });
      html += "</button>";
      continue;
    }
    html += "<span class='ecu-char-sprite'>" + spriteHtml + "</span>";
    html += "<span class='ecu-char-meta'>";
    html += "<span class='ecu-char-name'>" + esc(shortName) + "</span>";
    html += "<span class='ecu-char-sub'>";
    html += "Lv." + esc(String(char.level ?? ""));
    if (offServer) {
      html += "<span class='ecu-char-server'>" + esc(serverLabel) + "</span>";
    }
    html += "</span>";
    html += "</span></button>";
  }
  if (!html) html = "<div class='ecu-empty'>No characters online</div>";

  const targets = document.querySelectorAll(".charactersuic");
  for (let i = 0; i < targets.length; i++) {
    targets[i].innerHTML = html;
  }
  mountThemedChips(characters);
  syncActionsEnabled();
}
