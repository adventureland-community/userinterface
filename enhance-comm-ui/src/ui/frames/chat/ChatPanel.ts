/**
 * /comm Chat window — Hub pull_chats / pull_chat / send_message.
 */

import { getReact, e } from "../../../host/react";
import { getObserving } from "../../../host/al";
import {
  applyPullChatResult,
  applyPullChatsResult,
  baselineHubChatSeen,
  countHubChatUnread,
  ensurePartyConversation,
  formatHubUnreadBadge,
  getChatMessages,
  getHubActiveConversation,
  getHubActiveKey,
  getHubCharacters,
  hubChatKey,
  hubChatSince,
  listHubConversations,
  pullChatPage,
  pullChatsPage,
  rememberHubChat,
  selectHubChat,
  sendChatViaObserver,
  sendHubMessage,
  setHubActiveNew,
  subscribeChat,
  subscribeHubChat,
  type ChatMessage,
  type HubChatMessageRow,
  type HubConversation,
} from "../../../host/chat";
import {
  findPanelShell,
  PanelExpandButton,
} from "../../chrome/panelExpandControl";
import {
  listServerChatKeys,
  stepServerPage,
} from "../../../lib/chatServerPages";
import { resolveCommPhoneUi } from "../../../lib/viewport";
import { PeerPageDots } from "../../chrome/PeerPageDots";
import {
  bindSwipeDownClose,
  syncPhoneSheetOpenClass,
} from "../../chrome/phoneShell";
import { ensureChatCss } from "./chatCss";
import { installChatServerPageGestures } from "./chatServerPageGestures";

const POLL_MS = 5000;
/** Below this panel width, sidebar becomes a drawer (matches small saved layouts). */
const NARROW_PX = 440;

type SidebarFilter = "all" | "server" | "private" | "party";

const SIDEBAR_FILTERS: { id: SidebarFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "server", label: "Server" },
  { id: "private", label: "PM" },
  { id: "party", label: "Party" },
];

type PhoneHubSeg = "party" | "server" | "private";

const PHONE_HUB_SEGS: { id: PhoneHubSeg; label: string }[] = [
  { id: "party", label: "Party" },
  { id: "server", label: "Server" },
  { id: "private", label: "Whisper" },
];

const PHONE_QUICK_REPLIES = ["omw", "packing", "brb", "heal", "pull"] as const;


function isLoggedIn(): boolean {
  const id = (window as Window & { user_id?: string | number }).user_id;
  return id != null && String(id) !== "";
}

function serverUiLabel(serverKey: string | undefined): string {
  if (!serverKey) return "Server";
  const fn = (
    window as Window & { server_to_ui?: (key: string) => string }
  ).server_to_ui;
  if (typeof fn === "function") {
    try {
      const label = fn(serverKey);
      if (label) return String(label);
    } catch {
      /* fall through */
    }
  }
  // Trim stock keys like SR_EUII → EU I when server_to_ui missing.
  const raw = String(serverKey);
  if (raw.indexOf("SR_") === 0) return raw.slice(3);
  return raw;
}

function conversationTitle(chat: HubConversation): string {
  if (chat.type === "server") return serverUiLabel(chat.server);
  if (chat.type === "party") return "Party";
  if (chat.type === "new") return "New whisper";
  return chat.to || "Private";
}

function resolveCurrentServerKey(): string {
  const region =
    typeof window.server_region === "string" ? window.server_region : "";
  const ident =
    typeof window.server_identifier === "string"
      ? window.server_identifier
      : "";
  const servers =
    window.X && Array.isArray(window.X.servers) ? window.X.servers : [];
  if (region && ident) {
    for (let i = 0; i < servers.length; i++) {
      const s = servers[i] as {
        region?: string;
        name?: string;
        key?: string;
      };
      if (!s) continue;
      if (s.region === region && s.name === ident && s.key) {
        return String(s.key);
      }
    }
  }
  return "";
}

/** Prefer stock `X.servers` order for phone server pages. */
function readServerOrderKeys(): string[] {
  const servers =
    window.X && Array.isArray(window.X.servers) ? window.X.servers : [];
  const out: string[] = [];
  for (let i = 0; i < servers.length; i++) {
    const key = (servers[i] as { key?: string } | null)?.key;
    if (key) out.push(String(key));
  }
  return out;
}

function seedServerChats(): void {
  const servers =
    window.X && Array.isArray(window.X.servers) ? window.X.servers : [];
  for (let i = 0; i < servers.length; i++) {
    const server = servers[i] as { key?: string };
    if (!server || !server.key) continue;
    rememberHubChat({ type: "server", server: String(server.key) });
  }
}

function selectInitialServerChat(): void {
  if (getHubActiveKey()) return;
  const want = resolveCurrentServerKey();
  const list = listHubConversations();
  if (want) {
    const key = hubChatKey({ type: "server", server: want });
    if (selectHubChat(key)) return;
  }
  for (let i = 0; i < list.length; i++) {
    if (list[i].type === "server") {
      selectHubChat(list[i].key);
      return;
    }
  }
  if (list.length) selectHubChat(list[0].key);
}

function hubRowToChatMessage(
  row: HubChatMessageRow,
  chat: HubConversation,
): ChatMessage {
  const at = row.date ? Date.parse(row.date) : 0;
  return {
    id: row.id,
    at: Number.isFinite(at) ? at : 0,
    channel: chat.type === "private" || chat.type === "new" ? "pm" : "say",
    owner: row.fro || "",
    message: row.message || "",
  };
}

function sortedMessages(chat: HubConversation): HubChatMessageRow[] {
  const rows = chat.messages.slice();
  rows.sort((a, b) => {
    const ad = a.date || "";
    const bd = b.date || "";
    if (ad !== bd) return ad.localeCompare(bd);
    return String(a.id).localeCompare(String(b.id));
  });
  return rows;
}

function persistActiveDraft(
  draft: string,
  fromName: string,
  whisperTo: string,
): void {
  const active = getHubActiveConversation();
  if (!active) return;
  active.draft = draft;
  active.sender = fromName;
  if (active.type === "new") active.to = whisperTo;
}

function rowClassName(msg: ChatMessage, mine?: boolean): string {
  const parts = ["ecu-chat-row"];
  if (msg.local) parts.push("ecu-chat-local");
  if (mine) parts.push("ecu-chat-row--mine");
  if (msg.channel === "party") parts.push("ecu-chat-row--party");
  else if (msg.channel === "pm") parts.push("ecu-chat-row--pm");
  else if (msg.channel === "system") parts.push("ecu-chat-row--system");
  return parts.join(" ");
}

function isMineChatMessage(
  msg: ChatMessage,
  fromName: string,
  observingName: string,
): boolean {
  if (msg.local) return true;
  const owner = msg.owner && msg.owner !== "^" ? msg.owner : "";
  if (!owner) return false;
  const o = owner.toLowerCase();
  if (fromName && o === fromName.toLowerCase()) return true;
  if (observingName && msg.channel === "party" && o === observingName.toLowerCase()) {
    return true;
  }
  return false;
}

/** Compact clock; includes month/day when not today. */
export function formatChatTimestamp(at: number): string {
  if (!(at > 0)) return "";
  const d = new Date(at);
  if (!Number.isFinite(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return hh + ":" + mm;
  const mon = d.toLocaleString(undefined, { month: "short" });
  return mon + " " + d.getDate() + " " + hh + ":" + mm;
}

/** Drop stock "gray" etc. so CSS contrast wins over grey-on-grey. */
export function resolveChatInlineColor(
  channel: ChatMessage["channel"],
  color?: string,
): string | undefined {
  if (!color) return undefined;
  if (channel !== "say" && channel !== "system") return undefined;
  const c = String(color).trim().toLowerCase();
  if (
    c === "gray" ||
    c === "grey" ||
    c === "#808080" ||
    c === "#888" ||
    c === "#888888" ||
    c === "#999" ||
    c === "#999999"
  ) {
    return undefined;
  }
  return color;
}

function ChatRow(props: {
  msg: ChatMessage;
  onAuthorClick?: (name: string) => void;
  phoneUi?: boolean;
  fromName?: string;
  observingName?: string;
}): any {
  const msg = props.msg;
  const time = formatChatTimestamp(msg.at);
  const ownerName = msg.owner && msg.owner !== "^" ? msg.owner : "";
  const mine = isMineChatMessage(
    msg,
    props.fromName || "",
    props.observingName || "",
  );
  const owner = ownerName
    ? e(
        "button",
        {
          type: "button",
          className: "ecu-chat-owner",
          onClick: () => {
            if (props.onAuthorClick) props.onAuthorClick(ownerName);
          },
        },
        props.phoneUi ? ownerName : ownerName + ":",
      )
    : null;
  const inline = resolveChatInlineColor(msg.channel, msg.color);
  const style = inline ? { color: inline } : undefined;
  const body = e(
    "span",
    { className: "ecu-chat-body" },
    msg.message,
    msg.xserver ? e("span", { className: "ecu-chat-x" }, "[X]") : null,
  );

  if (props.phoneUi) {
    return e(
      "div",
      {
        className: "ecu-chat-line " + rowClassName(msg, mine),
        style,
        title: msg.at ? new Date(msg.at).toLocaleString() : undefined,
      },
      e(
        "div",
        { className: "ecu-chat-bubble" },
        e(
          "div",
          { className: "ecu-chat-bubble-meta" },
          owner,
          time ? e("span", { className: "ecu-chat-time" }, time) : null,
        ),
        body,
      ),
    );
  }

  return e(
    "div",
    {
      className: rowClassName(msg, mine),
      style,
      title: msg.at ? new Date(msg.at).toLocaleString() : undefined,
    },
    time ? e("span", { className: "ecu-chat-time" }, time) : null,
    owner,
    body,
  );
}

export type ChatPanelProps = {
  seedDraft?: string | null;
  seedWhisperTo?: string | null;
  openSeq?: number;
  /** Restore saved frame size after leaving FULL mode. */
  onFrameSizeRestore?: (size: { w: number; h: number }) => void;
  /** Phone swipe-down closes the chat panel. */
  onRequestClose?: () => void;
  /** CommUI resolved profile — prefer over raw window size. */
  phoneUi?: boolean;
};

export function ChatPanel(props: ChatPanelProps = {}): any {
  const React = getReact();
  ensureChatCss();

  const [, setRev] = React.useState(0);
  const bump = React.useCallback(() => {
    setRev((n: number) => n + 1);
  }, []);

  const [draft, setDraft] = React.useState("");
  const [fromName, setFromName] = React.useState("");
  const [whisperTo, setWhisperTo] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [statusErr, setStatusErr] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [listCursor, setListCursor] = React.useState(
    null as string | null,
  );
  const [listAfter, setListAfter] = React.useState(null as string | null);
  const [listCatchupAfter, setListCatchupAfter] = React.useState(
    null as string | null,
  );
  const [listLoading, setListLoading] = React.useState(false);
  const [listLoaded, setListLoaded] = React.useState(false);
  const [narrow, setNarrow] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const phoneUi =
    typeof props.phoneUi === "boolean"
      ? props.phoneUi
      : resolveCommPhoneUi();
  const [expanded, setExpanded] = React.useState(() => phoneUi);
  React.useEffect(() => {
    if (!phoneUi) setExpanded(false);
    else setExpanded(true);
  }, [phoneUi]);
  const [keyboardOpen, setKeyboardOpen] = React.useState(false);
  const [serverSheetOpen, setServerSheetOpen] = React.useState(false);
  const [listFilter, setListFilter] = React.useState("all" as SidebarFilter);

  const rootRef = React.useRef(null as HTMLDivElement | null);
  const mainRef = React.useRef(null as HTMLDivElement | null);
  const titleRef = React.useRef(null as HTMLDivElement | null);
  const logRef = React.useRef(null as HTMLDivElement | null);
  const stickBottomRef = React.useRef(true);
  const inputRef = React.useRef(null as HTMLInputElement | null);
  const loadingOlderRef = React.useRef(false);
  const catchupInFlightRef = React.useRef(false);
  const listLoadingRef = React.useRef(false);
  const listLoadedRef = React.useRef(false);
  const preExpandSizeRef = React.useRef(null as { w: number; h: number } | null);
  const listAfterRef = React.useRef(listAfter);
  const listCatchupRef = React.useRef(listCatchupAfter);
  const listCursorRef = React.useRef(listCursor);
  const draftRef = React.useRef(draft);
  const fromRef = React.useRef(fromName);
  const whisperRef = React.useRef(whisperTo);

  listAfterRef.current = listAfter;
  listCatchupRef.current = listCatchupAfter;
  listCursorRef.current = listCursor;
  draftRef.current = draft;
  fromRef.current = fromName;
  whisperRef.current = whisperTo;

  React.useEffect(() => {
    return subscribeHubChat(bump);
  }, [bump]);

  React.useEffect(() => {
    ensurePartyConversation();
    return subscribeChat(() => {
      const party = ensurePartyConversation();
      const msgs = getChatMessages();
      let latest: ChatMessage | null = null;
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].channel === "party") {
          latest = msgs[i];
          break;
        }
      }
      if (latest) {
        const date = new Date(latest.at).toISOString();
        party.latest = {
          id: String(latest.id),
          date,
          fro: latest.owner || "",
          message: latest.message || "",
        };
        if (getHubActiveKey() === "party") party.seen = date;
      }
      bump();
    });
  }, [bump]);

  const pullActiveChat = React.useCallback(
    async (older?: boolean) => {
      const chat = getHubActiveConversation();
      if (!chat || chat.type === "new" || chat.type === "party") return;
      if (chat.loading) return;
      if (older && !chat.cursor) return;

      // Initial / older loads show busy UI. Background catchup must stay quiet
      // so the status strip and Load-older button do not jump every poll.
      const showBusy = !!older || !chat.loaded;
      if (!showBusy) {
        if (catchupInFlightRef.current) return;
        catchupInFlightRef.current = true;
      } else {
        chat.loading = true;
        bump();
      }

      const args: {
        server?: string;
        character?: string;
        to?: string;
        cursor?: string | null;
        after?: string | null;
      } =
        chat.type === "server"
          ? { server: chat.server }
          : { character: chat.character, to: chat.to };

      let afterUsed: string | null = null;
      if (older) {
        args.cursor = chat.cursor;
      } else if (chat.after) {
        afterUsed = chat.catchup_after || hubChatSince(chat.after);
        args.after = afterUsed;
      }

      try {
        const res = await pullChatPage(args);
        if (!res.ok || !res.data) {
          chat.loading = false;
          if (showBusy) {
            setStatusErr(true);
            setStatus("Messages: " + (res.reason || "failed"));
          }
          bump();
          return;
        }

        applyPullChatResult(chat.key, res.data, !!older);
        const updated = getHubActiveConversation();
        if (updated && updated.key === chat.key && !older) {
          updated.catchup_after =
            afterUsed && res.data.more ? res.data.after : null;
        }
        if (showBusy) setStatusErr(false);
        bump();
      } finally {
        if (!showBusy) catchupInFlightRef.current = false;
      }
    },
    [bump],
  );

  const pullList = React.useCallback(
    async (older?: boolean) => {
      if (!isLoggedIn()) {
        setStatusErr(true);
        setStatus("Log in to load Hub chats");
        return;
      }
      if (listLoadingRef.current) return;
      if (older && !listCursorRef.current) return;

      const showListBusy = !!older || !listLoadedRef.current;
      listLoadingRef.current = true;
      if (showListBusy) setListLoading(true);
      const opts: { cursor?: string | null; after?: string | null } = {};
      if (older) {
        opts.cursor = listCursorRef.current;
      } else if (listAfterRef.current) {
        opts.after =
          listCatchupRef.current || hubChatSince(listAfterRef.current);
      }

      const res = await pullChatsPage(opts);
      listLoadingRef.current = false;
      if (showListBusy) setListLoading(false);
      if (!res.ok || !res.data) {
        setStatusErr(true);
        setStatus("Conversations: " + (res.reason || "failed"));
        bump();
        return;
      }

      applyPullChatsResult(res.data);
      if (!older) {
        setListCatchupAfter(
          listAfterRef.current && res.data.more ? res.data.after : null,
        );
        if (
          !listAfterRef.current ||
          (res.data.after || "") > (listAfterRef.current || "")
        ) {
          setListAfter(res.data.after);
        }
      }
      if (older || !listLoadedRef.current) {
        setListCursor(res.data.cursor);
      }
      listLoadedRef.current = true;
      setListLoaded(true);
      setStatusErr(false);
      bump();
    },
    [bump],
  );

  React.useEffect(() => {
    ensurePartyConversation();
    seedServerChats();
    selectInitialServerChat();
    const active = getHubActiveConversation();
    if (active) {
      setDraft(active.draft || "");
      setFromName(active.sender || "");
      setWhisperTo(active.to || "");
    }
    void (async () => {
      await pullList(false);
      selectInitialServerChat();
      const chat = getHubActiveConversation();
      if (chat && chat.type !== "new" && chat.type !== "party") {
        await pullActiveChat(false);
      }
      bump();
    })();

    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void pullActiveChat(false);
      void pullList(false);
    }, POLL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const next = entry.contentRect.width < NARROW_PX;
      setNarrow((prev) => (prev === next ? prev : next));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    // Phone FULL expand still uses the drawer — do not force the sidebar open.
    if (narrow) setSidebarOpen(false);
    else setSidebarOpen(true);
  }, [narrow, expanded]);

  // Soft keyboard — lift the expanded shell via --ecu-vv-keyboard (not padding).
  React.useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;
    const sync = () => {
      const inset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );
      const px = inset + "px";
      const root = rootRef.current;
      const shell = findPanelShell(root, "chat");
      if (root) root.style.setProperty("--ecu-vv-keyboard", px);
      if (shell) shell.style.setProperty("--ecu-vv-keyboard", px);
      if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--ecu-vv-keyboard", px);
        document.body.style.setProperty("--ecu-vv-keyboard", px);
      }
      setKeyboardOpen((prev) => (prev === inset > 0 ? prev : inset > 0));
      // Keep compose visible once the sheet has resized above the keyboard.
      if (inset > 0 && root) {
        const focused = root.querySelector(
          ".ecu-chat-input:focus, .ecu-chat-to:focus",
        ) as HTMLElement | null;
        if (focused && typeof focused.scrollIntoView === "function") {
          focused.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      }
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      const root = rootRef.current;
      const shell = findPanelShell(root, "chat");
      if (root) root.style.removeProperty("--ecu-vv-keyboard");
      if (shell) shell.style.removeProperty("--ecu-vv-keyboard");
      if (typeof document !== "undefined") {
        document.documentElement.style.removeProperty("--ecu-vv-keyboard");
        document.body.style.removeProperty("--ecu-vv-keyboard");
      }
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    let tries = 0;
    let timer = 0 as number | ReturnType<typeof setTimeout>;

    const apply = () => {
      if (cancelled) return;
      const shell = findPanelShell(rootRef.current, "chat");
      if (!shell) {
        if (tries < 12) {
          tries += 1;
          timer = window.setTimeout(apply, 50);
        }
        return;
      }

      if (expanded && phoneUi) {
        if (!preExpandSizeRef.current) {
          preExpandSizeRef.current = {
            w: Math.round(shell.offsetWidth),
            h: Math.round(shell.offsetHeight),
          };
        }
        shell.setAttribute("data-ecu-suspend-frame-resize", "1");
        shell.classList.add("ecu-chat-shell-expanded");
        syncPhoneSheetOpenClass();
        return;
      }

      shell.classList.remove("ecu-chat-shell-expanded");
      // on a desktop, expand makes the window large over the game; the frame keeps its saved size
      shell.classList.toggle("ecu-chat-shell-wide", expanded);
      if (expanded) {
        shell.setAttribute("data-ecu-suspend-frame-resize", "1");
        return;
      }
      shell.removeAttribute("data-ecu-suspend-frame-resize");
      syncPhoneSheetOpenClass();
      const saved = preExpandSizeRef.current;
      preExpandSizeRef.current = null;
      if (
        saved &&
        saved.w >= 80 &&
        saved.h >= 80 &&
        typeof props.onFrameSizeRestore === "function"
      ) {
        // After CSS fullscreen drops, put the persisted frame back.
        window.requestAnimationFrame(() => {
          props.onFrameSizeRestore!({ w: saved.w, h: saved.h });
        });
      }
    };

    apply();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      const shell = findPanelShell(rootRef.current, "chat");
      if (shell) {
        shell.classList.remove("ecu-chat-shell-expanded", "ecu-chat-shell-wide");
        shell.removeAttribute("data-ecu-suspend-frame-resize");
      }
      syncPhoneSheetOpenClass();
    };
  }, [expanded, phoneUi, props.onFrameSizeRestore]);

  React.useEffect(() => {
    if (!expanded || !phoneUi) return;
    const close = () => {
      if (typeof props.onRequestClose === "function") props.onRequestClose();
      else setExpanded(false);
    };
    return bindSwipeDownClose(titleRef.current, close);
  }, [expanded, phoneUi, props.onRequestClose]);

  React.useEffect(() => {
    if (props.openSeq == null) return;
    if (typeof props.seedDraft === "string") setDraft(props.seedDraft);
    if (typeof props.seedWhisperTo === "string") {
      persistActiveDraft(draftRef.current, fromRef.current, whisperRef.current);
      const chat = setHubActiveNew(props.seedWhisperTo);
      setDraft(chat.draft || "");
      setFromName(chat.sender || "");
      setWhisperTo(chat.to || props.seedWhisperTo);
      bump();
    }
    window.setTimeout(() => {
      const el = inputRef.current;
      if (el && typeof el.focus === "function") el.focus();
    }, 30);
  }, [props.openSeq, props.seedDraft, props.seedWhisperTo, bump]);

  const active = getHubActiveConversation();
  const conversations = listHubConversations();
  const characters = getHubCharacters();

  React.useEffect(() => {
    const el = logRef.current;
    if (!el || !stickBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [active?.messages.length, active?.key]);

  // Keep From selection valid when characters / active chat change.
  React.useEffect(() => {
    if (!active) return;
    if (fromName) {
      let ok = false;
      for (let i = 0; i < characters.length; i++) {
        if (characters[i].name === fromName) {
          ok = true;
          break;
        }
      }
      if (ok) return;
    }
    if (active.sender) {
      setFromName(active.sender);
      return;
    }
    if (characters.length) {
      let pick = characters[0].name;
      if (active.type === "server" && active.server) {
        for (let i = 0; i < characters.length; i++) {
          const c = characters[i];
          if (c.online && c.server === active.server) {
            pick = c.name;
            break;
          }
        }
      }
      setFromName(pick);
    }
  }, [active?.key, characters, fromName, active]);

  const selectConversation = (key: string) => {
    persistActiveDraft(draft, fromName, whisperTo);
    const chat = selectHubChat(key);
    if (!chat) return;
    setDraft(chat.draft || "");
    setFromName(chat.sender || "");
    setWhisperTo(chat.to || "");
    stickBottomRef.current = true;
    if (narrow) setSidebarOpen(false);
    if (chat.type !== "server") setServerSheetOpen(false);
    bump();
    if (chat.type !== "new" && chat.type !== "party") void pullActiveChat(false);
  };

  const selectConversationRef = React.useRef(selectConversation);
  selectConversationRef.current = selectConversation;
  const sidebarOpenRef = React.useRef(sidebarOpen);
  sidebarOpenRef.current = sidebarOpen;
  const activeTypeRef = React.useRef(active?.type || "");
  activeTypeRef.current = active?.type || "";

  React.useEffect(() => {
    if (!narrow) return;
    if (!phoneUi) return;
    const main = mainRef.current;
    if (!main) return;
    return installChatServerPageGestures(main, {
      isBlocked: () =>
        sidebarOpenRef.current || activeTypeRef.current === "new",
      onPageSwipe: (dir) => {
        const keys = listServerChatKeys(
          listHubConversations(),
          readServerOrderKeys(),
        );
        if (keys.length < 2) return;
        const want = resolveCurrentServerKey();
        const fallback = want
          ? hubChatKey({ type: "server", server: want })
          : null;
        const next = stepServerPage(
          keys,
          getHubActiveKey(),
          dir,
          fallback,
        );
        if (next && next !== getHubActiveKey()) {
          selectConversationRef.current(next);
        }
      },
    });
  }, [narrow, phoneUi]);

  const startNewWhisper = (to?: string) => {
    persistActiveDraft(draft, fromName, whisperTo);
    const chat = setHubActiveNew(to);
    setDraft(chat.draft || "");
    setFromName(chat.sender || "");
    setWhisperTo(chat.to || to || "");
    stickBottomRef.current = true;
    if (narrow) setSidebarOpen(false);
    setServerSheetOpen(false);
    bump();
    window.setTimeout(() => {
      const el = inputRef.current;
      if (el && typeof el.focus === "function") el.focus();
    }, 30);
  };

  const selectFirstPrivateChat = (): void => {
    const list = listHubConversations();
    for (let i = 0; i < list.length; i++) {
      if (list[i].type === "private") {
        selectConversation(list[i].key);
        return;
      }
    }
    startNewWhisper();
  };

  const selectDefaultServerChat = (): void => {
    const want = resolveCurrentServerKey();
    if (want) {
      rememberHubChat({ type: "server", server: want });
      selectConversation(hubChatKey({ type: "server", server: want }));
      return;
    }
    const list = listHubConversations();
    for (let i = 0; i < list.length; i++) {
      if (list[i].type === "server") {
        selectConversation(list[i].key);
        return;
      }
    }
    seedServerChats();
    const keys = readServerOrderKeys();
    if (keys.length) {
      rememberHubChat({ type: "server", server: keys[0] });
      selectConversation(hubChatKey({ type: "server", server: keys[0] }));
    }
  };

  const activatePhoneHubSeg = (seg: PhoneHubSeg) => {
    if (seg === "party") {
      setListFilter("party");
      ensurePartyConversation();
      selectConversation("party");
      return;
    }
    if (seg === "server") {
      setListFilter("server");
      selectDefaultServerChat();
      return;
    }
    setListFilter("private");
    if (active?.type === "private" || active?.type === "new") return;
    selectFirstPrivateChat();
  };

  const loadOlder = async () => {
    if (loadingOlderRef.current) return;
    const chat = getHubActiveConversation();
    if (!chat || chat.loading || !chat.cursor) return;
    const el = logRef.current;
    const prevHeight = el ? el.scrollHeight : 0;
    const prevTop = el ? el.scrollTop : 0;
    loadingOlderRef.current = true;
    stickBottomRef.current = false;
    try {
      await pullActiveChat(true);
      window.requestAnimationFrame(() => {
        const node = logRef.current;
        if (!node) return;
        node.scrollTop = node.scrollHeight - prevHeight + prevTop;
      });
    } finally {
      loadingOlderRef.current = false;
    }
  };

  const onLogScroll = () => {
    const el = logRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickBottomRef.current = dist < 40;
  };

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? draftRef.current).trim();
    if (!text || sending) return;
    const chat = getHubActiveConversation();
    if (!chat) {
      setStatusErr(true);
      setStatus("No conversation selected");
      return;
    }

    if (chat.type === "party") {
      const obs = getObserving();
      if (!obs || !obs.name) {
        setStatusErr(true);
        setStatus("Observe a character for party chat");
        return;
      }
      setSending(true);
      const result = sendChatViaObserver("party", text);
      setSending(false);
      if (!result.ok) {
        setStatusErr(true);
        setStatus(result.reason || "party send failed");
        return;
      }
      setStatusErr(false);
      setStatus(`Party via ${obs.name}`);
      setDraft("");
      stickBottomRef.current = true;
      return;
    }

    if (!isLoggedIn()) {
      setStatusErr(true);
      setStatus("Log in to send Hub chat");
      return;
    }
    if (!fromName) {
      setStatusErr(true);
      setStatus("Pick a From character");
      return;
    }
    const to =
      chat.type === "new"
        ? whisperTo.trim()
        : chat.type === "private"
          ? String(chat.to || "").trim()
          : "";
    if (chat.type !== "server" && !to) {
      setStatusErr(true);
      setStatus("Enter a recipient");
      return;
    }

    setSending(true);
    setStatusErr(false);
    setStatus("Sending…");

    const res = await sendHubMessage({
      character: fromName,
      message: text,
      server: chat.type === "server" ? chat.server : undefined,
      to: chat.type === "server" ? undefined : to,
    });

    setSending(false);
    if (!res.ok) {
      setStatusErr(true);
      setStatus("Send failed: " + (res.reason || "error"));
      return;
    }

    setDraft("");
    stickBottomRef.current = true;
    setStatusErr(false);
    setStatus(
      chat.type === "server"
        ? `Sent as ${fromName}`
        : `Whisper → ${to} as ${fromName}`,
    );

    if (chat.type === "new") {
      const saved = rememberHubChat({
        type: "private",
        character: fromName,
        to,
      });
      chat.to = "";
      selectHubChat(saved.key);
      setWhisperTo(saved.to || to);
      bump();
      window.setTimeout(() => {
        void pullActiveChat(false);
        void pullList(false);
      }, 250);
      return;
    }

    window.setTimeout(() => {
      void pullActiveChat(false);
      void pullList(false);
    }, 250);
  };

  const observing = getObserving();
  const observingName = observing && observing.name ? String(observing.name) : "";
  const canParty = !!(observing && observing.name);
  const isParty = !!(active && active.type === "party");
  const partyMessages = isParty
    ? getChatMessages().filter((m) => m.channel === "party")
    : [];
  const messages = active && !isParty ? sortedMessages(active) : [];
  const title = active ? conversationTitle(active) : "Chat";

  let phoneHubActiveSeg: PhoneHubSeg = "server";
  if (active?.type === "party") phoneHubActiveSeg = "party";
  else if (active?.type === "private" || active?.type === "new") {
    phoneHubActiveSeg = "private";
  }

  const statusLine = !isLoggedIn() && !isParty
    ? "Log in to use Hub chat"
    : isParty && !canParty
      ? "Observe a character to use party chat"
      : statusErr
        ? status
        : status;
  const titleBusy = !!(active && active.loading && !active.loaded && !isParty);

  const fromOptions: any[] = [];
  for (let i = 0; i < characters.length; i++) {
    const c = characters[i];
    const label =
      c.name +
      (c.online && c.server ? " · " + serverUiLabel(c.server) : "");
    fromOptions.push(
      e("option", { key: c.name, value: c.name }, label),
    );
  }
  if (!fromOptions.length) {
    fromOptions.push(
      e("option", { key: "", value: "" }, "No characters"),
    );
  }

  const sidebarRows: any[] = [];
  for (let i = 0; i < conversations.length; i++) {
    const chat = conversations[i];
    if (listFilter === "server" && chat.type !== "server") continue;
    if (listFilter === "private" && chat.type !== "private") continue;
    if (listFilter === "party" && chat.type !== "party") continue;
    baselineHubChatSeen(chat);
    const latest = chat.latest;
    const preview = latest
      ? (latest.fro || "") + ": " + (latest.message || "")
      : chat.type === "party"
        ? canParty
          ? "Live party chat while observing"
          : "Observe a character to use"
        : "No messages yet";
    const when = latest?.date ? formatChatTimestamp(Date.parse(latest.date)) : "";
    const selected = !!(active && active.key === chat.key);
    let unreadCount = countHubChatUnread(chat, selected);
    if (chat.type === "party" && !selected && chat.seen) {
      const seenMs = Date.parse(chat.seen);
      if (Number.isFinite(seenMs)) {
        const partyMsgs = getChatMessages();
        let partyUnread = 0;
        for (let j = 0; j < partyMsgs.length; j++) {
          const m = partyMsgs[j];
          if (m.channel !== "party" || m.local) continue;
          if (m.at > seenMs) partyUnread += 1;
        }
        if (partyUnread > unreadCount) unreadCount = partyUnread;
      }
    }
    const unreadBadge = formatHubUnreadBadge(unreadCount);
    sidebarRows.push(
      e(
        "button",
        {
          key: chat.key,
          type: "button",
          className:
            "ecu-chat-conv" +
            (selected ? " is-active" : "") +
            (unreadCount > 0 ? " is-unread" : "") +
            (chat.type === "server"
              ? " is-server"
              : chat.type === "party"
                ? " is-party"
                : " is-private"),
          onClick: () => selectConversation(chat.key),
        },
        e(
          "span",
          { className: "ecu-chat-conv-top" },
          e(
            "span",
            { className: "ecu-chat-conv-label" },
            conversationTitle(chat),
            unreadBadge
              ? e(
                  "span",
                  {
                    className: "ecu-chat-unread-badge",
                    "aria-label": unreadCount + " unread",
                  },
                  unreadBadge,
                )
              : null,
          ),
          when
            ? e("span", { className: "ecu-chat-conv-time" }, when)
            : null,
        ),
        e("span", { className: "ecu-chat-conv-preview" }, preview),
      ),
    );
  }
  if (!sidebarRows.length) {
    sidebarRows.push(
      e(
        "div",
        { key: "empty-filter", className: "ecu-chat-sidebar-empty" },
        listFilter === "all"
          ? "No conversations yet."
          : "No " + listFilter + " chats.",
      ),
    );
  }

  const phoneHubSegButtons: any[] = [];
  if (phoneUi) {
    for (let i = 0; i < PHONE_HUB_SEGS.length; i++) {
      const seg = PHONE_HUB_SEGS[i];
      phoneHubSegButtons.push(
        e(
          "button",
          {
            key: seg.id,
            type: "button",
            className:
              "ecu-chat-phone-seg-btn" +
              (phoneHubActiveSeg === seg.id ? " is-on" : ""),
            "aria-pressed": phoneHubActiveSeg === seg.id,
            onClick: () => activatePhoneHubSeg(seg.id),
          },
          seg.label,
        ),
      );
    }
  }

  const serverSheetRows: any[] = [];
  if (phoneUi) {
    const servers =
      window.X && Array.isArray(window.X.servers) ? window.X.servers : [];
    for (let i = 0; i < servers.length; i++) {
      const server = servers[i] as {
        key?: string;
        region?: string;
        name?: string;
        players?: number;
      };
      if (!server?.key) continue;
      const key = hubChatKey({ type: "server", server: String(server.key) });
      const selected = active?.key === key;
      const label = serverUiLabel(String(server.key));
      const online = Number(server.players) || 0;
      serverSheetRows.push(
        e(
          "button",
          {
            key: key,
            type: "button",
            className:
              "ecu-chat-server-sheet-row" + (selected ? " is-active" : ""),
            onClick: () => {
              rememberHubChat({ type: "server", server: String(server.key) });
              selectConversation(key);
              setServerSheetOpen(false);
            },
          },
          e("span", { className: "ecu-chat-server-sheet-label" }, label),
          e(
            "span",
            { className: "ecu-chat-server-sheet-count" },
            String(online) + " online",
          ),
        ),
      );
    }
  }

  const quickReplyChips: any[] = [];
  if (phoneUi) {
    for (let i = 0; i < PHONE_QUICK_REPLIES.length; i++) {
      const text = PHONE_QUICK_REPLIES[i];
      quickReplyChips.push(
        e(
          "button",
          {
            key: text,
            type: "button",
            className: "ecu-chat-quick-chip",
            disabled: sending || (isParty ? !canParty : !isLoggedIn()),
            onClick: () => {
              setDraft(text);
              draftRef.current = text;
              void send(text);
            },
          },
          text,
        ),
      );
    }
  }

  const filterButtons: any[] = [];
  for (let i = 0; i < SIDEBAR_FILTERS.length; i++) {
    const f = SIDEBAR_FILTERS[i];
    filterButtons.push(
      e(
        "button",
        {
          key: f.id,
          type: "button",
          className:
            "ecu-chat-filter-btn" + (listFilter === f.id ? " is-active" : ""),
          "aria-pressed": listFilter === f.id,
          onClick: () => setListFilter(f.id),
        },
        f.label,
      ),
    );
  }

  const logChildren: any[] = [];
  if (isParty) {
    if (partyMessages.length) {
      for (let i = 0; i < partyMessages.length; i++) {
        const msg = partyMessages[i];
        logChildren.push(
          e(ChatRow, {
            key: msg.id,
            msg,
            phoneUi,
            fromName,
            observingName,
            onAuthorClick: (name: string) => startNewWhisper(name),
          }),
        );
      }
    } else {
      logChildren.push(
        e(
          "div",
          { key: "empty", className: "ecu-chat-empty" },
          canParty
            ? "No party messages yet. Send below — uses the observed character."
            : "Observe a character to send and receive party chat.",
        ),
      );
    }
  } else {
    if (active && active.cursor) {
      logChildren.push(
        e(
          "div",
          { key: "older", className: "ecu-chat-history-top" },
          e(
            "button",
            {
              type: "button",
              className: "ecu-chat-load-older",
              disabled: !!active.loading,
              onClick: () => {
                void loadOlder();
              },
            },
            active.loading ? "Loading…" : "Load older",
          ),
        ),
      );
    } else if (active && active.loaded) {
      logChildren.push(
        e(
          "div",
          { key: "end", className: "ecu-chat-history-end" },
          "— beginning —",
        ),
      );
    }

    if (messages.length) {
      for (let i = 0; i < messages.length; i++) {
        const row = messages[i];
        const msg = hubRowToChatMessage(row, active!);
        logChildren.push(
          e(ChatRow, {
            key: msg.id,
            msg,
            phoneUi,
            fromName,
            observingName,
            onAuthorClick: (name: string) => startNewWhisper(name),
          }),
        );
      }
    } else {
      logChildren.push(
        e(
          "div",
          { key: "empty", className: "ecu-chat-empty" },
          active?.type === "new"
            ? "Start a private message."
            : active?.loading
              ? "Loading messages…"
              : "No messages yet.",
        ),
      );
    }
  }

  return e(
    "div",
    {
      className:
        "ecu-chat" +
        (phoneUi ? " is-phone" : "") +
        (narrow ? " is-narrow" : "") +
        (narrow && sidebarOpen ? " is-sidebar-open" : "") +
        (expanded ? " is-expanded" : "") +
        (keyboardOpen ? " is-keyboard" : ""),
      "data-ecu-chat": "1",
      ref: rootRef,
    },
    e(
      "div",
      { className: "ecu-chat-layout" },
      narrow && sidebarOpen
        ? e("button", {
            key: "backdrop",
            type: "button",
            className: "ecu-chat-backdrop",
            "aria-label": "Close conversations",
            onClick: () => setSidebarOpen(false),
          })
        : null,
      e(
        "aside",
        {
          className: "ecu-chat-sidebar",
          "aria-label": "Conversations",
          "aria-hidden":
            narrow && !sidebarOpen ? "true" : undefined,
        },
        e(
          "div",
          { className: "ecu-chat-sidebar-actions" },
          e(
            "div",
            {
              className: "ecu-chat-filter",
              role: "group",
              "aria-label": "Filter conversations",
            },
            filterButtons,
          ),
          e(
            "button",
            {
              type: "button",
              className: "ecu-chat-sidebar-btn",
              onClick: () => startNewWhisper(),
            },
            "New whisper",
          ),
          listCursor
            ? e(
                "button",
                {
                  type: "button",
                  className: "ecu-chat-sidebar-btn",
                  disabled: listLoading,
                  onClick: () => {
                    void pullList(true);
                  },
                },
                listLoading ? "Loading…" : "More chats",
              )
            : null,
        ),
        e("div", { className: "ecu-chat-conv-list" }, sidebarRows),
      ),
      e(
        "div",
        { className: "ecu-chat-main", ref: mainRef },
        e(
          "div",
          {
            ref: titleRef,
            className: "ecu-chat-title" + (titleBusy ? " is-busy" : ""),
          },
          narrow && !phoneUi
            ? e(
                "button",
                {
                  type: "button",
                  className:
                    "ecu-chat-title-toggle" +
                    (sidebarOpen ? " is-open" : ""),
                  onClick: () => setSidebarOpen(!sidebarOpen),
                  "aria-expanded": sidebarOpen,
                },
                sidebarOpen ? "Hide" : "Chats",
              )
            : null,
          phoneUi && phoneHubActiveSeg === "private"
            ? e(
                "button",
                {
                  type: "button",
                  className:
                    "ecu-chat-title-toggle" +
                    (sidebarOpen ? " is-open" : ""),
                  onClick: () => setSidebarOpen(!sidebarOpen),
                  "aria-expanded": sidebarOpen,
                },
                sidebarOpen ? "Hide" : "Chats",
              )
            : null,
          !(phoneUi && active?.type === "server")
            ? e("span", { className: "ecu-chat-title-label" }, title)
            : null,
          phoneUi && active?.type === "server"
            ? e(
                "button",
                {
                  type: "button",
                  className:
                    "ecu-chat-server-pick" +
                    (serverSheetOpen ? " is-open" : ""),
                  "aria-expanded": serverSheetOpen,
                  onClick: () => setServerSheetOpen(!serverSheetOpen),
                },
                title,
                e("span", { className: "ecu-chat-server-pick-caret" }, "▾"),
              )
            : null,
          !isParty
            ? e(
                "label",
                {
                  className: "ecu-chat-title-from",
                  title: "Send as",
                },
                e("span", { className: "ecu-chat-title-from-sep" }, "·"),
                e(
                  "select",
                  {
                    className: "ecu-chat-from",
                    value: fromName,
                    disabled: sending || !characters.length,
                    onChange: (ev: any) => setFromName(ev.target.value),
                    "aria-label": "Send as character",
                  },
                  fromOptions,
                ),
              )
            : canParty
              ? e(
                  "span",
                  {
                    className: "ecu-chat-title-from ecu-chat-title-from--party",
                    title: "Party via observed character",
                  },
                  "· " + (observing && observing.name ? observing.name : "party"),
                )
              : null,
          e(PanelExpandButton, {
            expanded,
            onToggle: () => setExpanded(!expanded),
            expandTitle: "Expand chat",
            restoreTitle: "Restore chat size",
            className: "ecu-chat-expand",
          }),
        ),
        (() => {
          if (!narrow || phoneUi) return null;
          const serverKeys = listServerChatKeys(
            conversations,
            readServerOrderKeys(),
          );
          if (serverKeys.length < 2) return null;
          const pages: Array<{ key: string; label: string }> = [];
          for (let i = 0; i < serverKeys.length; i++) {
            const key = serverKeys[i];
            let label = key;
            for (let j = 0; j < conversations.length; j++) {
              if (conversations[j].key === key) {
                label = conversationTitle(conversations[j]);
                break;
              }
            }
            pages.push({ key, label });
          }
          return e(PeerPageDots, {
            pages,
            activeKey: active?.key || null,
            onSelect: (key: string) => selectConversation(key),
            ariaLabel: "Server chats",
            className: "ecu-chat-server-dots",
          });
        })(),
        e(
          "div",
          {
            className: "ecu-chat-log",
            ref: logRef,
            onScroll: onLogScroll,
          },
          logChildren,
        ),
        statusLine
          ? e(
              "div",
              {
                className:
                  "ecu-chat-status is-visible" +
                  (statusErr ||
                  (!isLoggedIn() && !isParty) ||
                  (isParty && !canParty)
                    ? " is-err"
                    : ""),
              },
              statusLine,
            )
          : null,
        phoneUi && serverSheetOpen
          ? e("button", {
              key: "server-sheet-backdrop",
              type: "button",
              className: "ecu-chat-server-sheet-backdrop",
              "aria-label": "Close server list",
              onClick: () => setServerSheetOpen(false),
            })
          : null,
        phoneUi && serverSheetOpen
          ? e(
              "div",
              {
                key: "server-sheet",
                className: "ecu-chat-server-sheet",
                role: "dialog",
                "aria-label": "Server chats",
              },
              e("div", { className: "ecu-chat-server-sheet-head" }, "Servers"),
              e("div", { className: "ecu-chat-server-sheet-list" }, serverSheetRows),
            )
          : null,
        phoneUi
          ? e(
              "div",
              {
                className: "ecu-chat-phone-hub ecu-chat-phone-hub--foot",
                role: "group",
                "aria-label": "Chat channel",
              },
              e("div", { className: "ecu-chat-phone-seg" }, phoneHubSegButtons),
            )
          : null,
        e(
          "div",
          { className: "ecu-chat-compose" },
          phoneUi && quickReplyChips.length
            ? e(
                "div",
                {
                  className: "ecu-chat-quick-row",
                  role: "group",
                  "aria-label": "Quick replies",
                },
                quickReplyChips,
              )
            : null,
          e(
            "div",
            { className: "ecu-chat-compose-row" },
            active && active.type === "new"
              ? e("input", {
                  className: "ecu-chat-to",
                  type: "text",
                  placeholder: "To…",
                  value: whisperTo,
                  maxLength: 12,
                  disabled: sending,
                  onChange: (ev: any) => setWhisperTo(ev.target.value),
                  spellCheck: false,
                  "aria-label": "Whisper to",
                  title: "Whisper to",
                })
              : null,
            e("input", {
              className: "ecu-chat-input",
              ref: inputRef,
              type: "text",
              placeholder: isParty
                ? canParty
                  ? "Party message…"
                  : "Observe to party chat…"
                : active?.type === "new" || active?.type === "private"
                  ? "Private message…"
                  : "Message…",
              value: draft,
              disabled:
                sending ||
                (isParty ? !canParty : !isLoggedIn()),
              onChange: (ev: any) => setDraft(ev.target.value),
              onKeyDown: (ev: any) => {
                if (ev.key === "Enter") {
                  ev.preventDefault();
                  void send();
                }
              },
              spellCheck: false,
              maxLength: 1200,
            }),
            e(
              "button",
              {
                type: "button",
                className: "ecu-chat-send",
                disabled:
                  sending ||
                  !draft.trim() ||
                  (isParty
                    ? !canParty
                    : !isLoggedIn() ||
                      !fromName ||
                      (active?.type === "new" && !whisperTo.trim())),
                onClick: () => {
                  void send();
                },
              },
              sending ? "…" : "Send",
            ),
          ),
        ),
        phoneUi && props.onRequestClose
          ? e(
              "button",
              {
                type: "button",
                className: "ecu-chat-phone-done",
                onClick: () =>
                  props.onRequestClose && props.onRequestClose(),
              },
              "Done",
            )
          : null,
      ),
    ),
  );
}
