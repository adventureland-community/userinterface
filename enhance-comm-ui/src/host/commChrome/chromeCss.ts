import { COOLTIP_CSS } from "../../ui/chrome/cooltipCss";
import { CHROME_ARRANGE_CSS } from "./chromeArrangeCss";
import { EFFECTS_ICON_CSS } from "./effectsIconCss";

const STYLE_ID = "comm-ui-chrome-css";

/** Hide stock TOGGLE; keep `.disconnected` (connection-lost reload). */
export const STOCK_BOTTOM_TOGGLE_HIDE =
  "#bottom > .gamebutton:not(.disconnected)";

/**
 * Below #comm-ui (260) so panels/modals (bag, Layout toggles) paint and win
 * hits over empty chrome. Interactive targets keep pointer-events:auto.
 * Phone dock (240) and modal portals sit above desktop #bottom.
 */
export const BOTTOM_CHROME_Z_INDEX = 201;

/** Interactive chrome controls — containers stay pointer-events: none. */
export const BOTTOM_CHROME_HIT_TARGETS = [
  ".ecu-chrome-stack .ecu-actions",
  ".ecu-chrome-stack .ecu-btn",
  ".ecu-chrome-stack .ecu-chrome",
  ".ecu-chrome-stack .ecu-char",
  ".ecu-chrome-stack .ecu-server-dd-trigger",
  ".ecu-chrome-stack .ecu-server-dd-menu",
  ".ecu-chrome-stack .ecu-server-dd-option",
  "#bottom > .gamebutton.disconnected",
].join(",\n");

export function injectChromeCss(): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.append(style);
  }
  // #bottom below #comm-ui (260): panels win over the strip; empty #bottom is
  // pointer-events:none so chrome buttons still receive hits in their boxes.
  style.textContent = `
/* Hide stock observe gamebuttons — never restyle .gamebutton.block into the strip */
#observeui {
  display: none !important;
}
${EFFECTS_ICON_CSS}
${COOLTIP_CSS}

#bottom {
  position: fixed;
  left: 0;
  right: 0;
  /* Phone Material dock sets --ecu-phone-dock-h so chips/keys stay tappable. */
  bottom: var(--ecu-phone-dock-h, 0px);
  z-index: ${BOTTOM_CHROME_Z_INDEX};
  padding: 8px 10px calc(10px + env(safe-area-inset-bottom, 0px));
  text-align: center;
  pointer-events: none;
  background: none !important;
  background-image: none !important;
  transition: bottom 0.15s ease;
}
#bottom .ecu-chrome-stack {
  pointer-events: none;
}
${BOTTOM_CHROME_HIT_TARGETS} {
  pointer-events: auto;
}

/* Vertical stack: action bar above character/server strip */
.ecu-chrome-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  width: auto;
  max-width: min(96vw, 1200px);
  margin: 0 auto;
  pointer-events: none;
}

/* Secondary control cluster — compact icon buttons */
.ecu-actions {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: stretch;
  justify-content: center;
  gap: 6px;
  padding: 4px 6px;
  background: rgba(14, 14, 14, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-sizing: border-box;
  align-self: center;
}

.ecu-btn {
  appearance: none;
  border: 1px solid #7a7a7a;
  border-radius: 0;
  background: #252525;
  color: #f5f5f5;
  font: inherit;
  font-size: 16px;
  font-weight: 500 !important;
  letter-spacing: 0.02em;
  text-shadow: none !important;
  box-shadow: none !important;
  text-transform: none;
  box-sizing: border-box;
  padding: 0 18px;
  min-width: 88px;
  min-height: 40px;
  height: 40px;
  margin: 0;
  cursor: pointer;
  line-height: 1.2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}
.ecu-btn-icon-only {
  min-width: 36px;
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
}
.ecu-btn[data-ecu-chat] {
  position: relative;
  overflow: visible;
}
.ecu-btn[data-ecu-chat] .ecu-chat-badge {
  position: absolute;
  top: -7px;
  right: -8px;
  min-width: 22px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #d33;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  font-family: Consolas, "Segoe UI", Tahoma, sans-serif;
  letter-spacing: 0;
  line-height: 18px;
  text-align: center;
  box-shadow: 0 0 0 1px #1a1a1a;
  pointer-events: none;
}
.ecu-btn-icon {
  display: block;
  width: 18px;
  height: 18px;
  pointer-events: none;
}
.ecu-btn:hover {
  background: #343434;
  border-color: #a0a0a0;
  color: #fff;
}
.ecu-btn:active {
  background: #3d3d3d;
}
.ecu-btn:disabled,
.ecu-btn.is-disabled {
  opacity: 0.4;
  cursor: default;
  pointer-events: none;
}
.ecu-btn.is-on {
  border-color: #9dd4ec;
  background: #2a3640;
  color: #9dd4ec;
}

/* Primary strip: character chips + server only */
.ecu-chrome {
  display: inline-flex;
  flex-direction: row;
  align-items: stretch;
  justify-content: center;
  gap: 0;
  width: auto;
  max-width: 100%;
  margin: 0;
  pointer-events: none;
  background: rgba(14, 14, 14, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-sizing: border-box;
  min-height: 68px;
  height: 68px;
  overflow: visible;
}

.ecu-strip-sep {
  flex: 0 0 1px;
  width: 1px;
  align-self: stretch;
  margin: 10px 0;
  background: rgba(255, 255, 255, 0.14);
}

.charactersui.charactersuic {
  display: flex !important;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: 2px;
  padding: 4px 8px;
  max-width: min(78vw, 920px);
  min-width: 0;
  flex: 0 1 auto;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x;
  text-align: left;
}

.ecu-char {
  appearance: none;
  border: 0;
  background: transparent;
  color: #eee;
  font: inherit;
  font-weight: 400 !important;
  text-shadow: none !important;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex: 0 0 auto;
  min-width: 0;
  max-width: 240px;
  height: 100%;
  padding: 0 12px 0 6px;
  cursor: pointer;
  text-align: left;
  line-height: 1.15;
  overflow: hidden;
}
.ecu-char:hover { background: rgba(255, 255, 255, 0.07); }
.ecu-char.is-active {
  background: rgba(225, 55, 88, 0.2);
  box-shadow: inset 0 -3px 0 #e13758;
}
.ecu-char.is-active:hover {
  background: rgba(225, 55, 88, 0.28);
}

.ecu-char-sprite {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  overflow: hidden;
}
.ecu-char-sprite > * {
  transform: scale(1.2);
  transform-origin: center center;
}
.ecu-char-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 3px;
  min-width: 0;
  overflow: hidden;
}
.ecu-char-name {
  font-size: 18px;
  font-weight: 500 !important;
  letter-spacing: 0.02em;
  color: #f5f5f5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 170px;
  text-shadow: none !important;
}
.ecu-char-sub {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  font-weight: 400 !important;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  text-shadow: none !important;
}
/* Off-realm hint — only when char.server !== current (stock orange accent) */
.ecu-char-server {
  flex: 0 0 auto;
  color: #f3a05d;
  font-size: 14px;
  font-weight: 400 !important;
  letter-spacing: 0.02em;
  text-shadow: none !important;
}
.ecu-empty {
  display: inline-flex;
  align-items: center;
  height: 100%;
  padding: 0 16px;
  color: rgba(255, 255, 255, 0.45);
  font-size: 16px;
  font-weight: 400 !important;
  text-shadow: none !important;
}

.serversui.serversuic,
.serversuic,
#bottom .serversui,
#bottom .serversuic {
  display: flex !important;
  position: relative;
  flex: 0 0 auto;
  align-items: stretch;
  margin: 0 !important;
  /* Stock comm.css sets overflow:auto on #bottom .serversui — clips upward menu. */
  overflow: visible !important;
}
.ecu-server-dd {
  position: relative;
  display: flex;
  min-width: 0;
  text-align: left;
  height: 100%;
  overflow: visible;
}
.ecu-server-dd-trigger {
  appearance: none;
  border: 0;
  background: transparent;
  color: #eee;
  font: inherit;
  font-weight: 400 !important;
  text-shadow: none !important;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 100%;
  padding: 0 16px;
  cursor: pointer;
  text-align: left;
  line-height: 1.15;
  min-width: 188px;
  box-sizing: border-box;
}
.ecu-server-dd-trigger:hover { background: rgba(255, 255, 255, 0.07); }
.ecu-server-dd.is-open .ecu-server-dd-trigger {
  background: rgba(133, 199, 107, 0.16);
  box-shadow: inset 0 -3px 0 #85c76b;
}
.ecu-server-dd-meta {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 3px;
  min-width: 0;
}
.ecu-server-dd-name {
  font-size: 21px;
  font-weight: 400 !important;
  color: #f2f2f2;
  white-space: nowrap;
  text-shadow: none !important;
}
.ecu-server-dd-sub {
  flex: 0 0 auto;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  color: #85c76b;
  white-space: nowrap;
  text-shadow: none !important;
}
/* Current connection RTT from host globals pings[] / ping_ack */
.ecu-server-dd-ping {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
  min-width: 52px;
}
.ecu-server-dd-bars {
  display: flex;
  align-items: flex-end;
  gap: 1px;
  height: 18px;
}
.ecu-server-dd-bar {
  display: block;
  width: 3px;
  min-height: 2px;
  background: #8ab4c9;
  opacity: 0.92;
}
.ecu-server-dd-ping-ms {
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  color: #8ab4c9;
  white-space: nowrap;
  text-shadow: none !important;
  font-weight: 400 !important;
}
.ecu-server-dd-chevron {
  flex: 0 0 auto;
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 6px solid rgba(255, 255, 255, 0.5);
}
.ecu-server-dd.is-open .ecu-server-dd-chevron {
  transform: rotate(180deg);
  border-top-color: #85c76b;
}
.ecu-server-dd-menu {
  display: none;
  position: absolute;
  left: auto;
  right: 0;
  bottom: calc(100% + 6px);
  min-width: 100%;
  width: max(100%, 280px);
  z-index: 270;
  max-height: min(42vh, 320px);
  overflow: auto;
  padding: 4px;
  background: #141414;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.6);
  pointer-events: auto;
}
.ecu-server-dd.is-open .ecu-server-dd-menu { display: block; }
/* An open menu cannot leave the layer of its strip or panel, so that layer comes up with it. */
#bottom:has(.ecu-server-dd.is-open) { z-index: 270; }
#comm-ui .comm-pos-panel:has(.ecu-qsearch-menu, .comm-mail__suggest, .comm-bag-shrine-popover, .comm-pos-wc-menu) {
  z-index: 105 !important;
}
.ecu-server-dd-option {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  margin: 0;
  border: 0;
  background: transparent;
  color: #eee;
  font: inherit;
  font-size: 18px;
  font-weight: 400 !important;
  text-shadow: none !important;
  cursor: pointer;
  text-align: left;
  box-sizing: border-box;
}
.ecu-server-dd-option:hover { background: rgba(255, 255, 255, 0.08); }
.ecu-server-dd-option.is-active {
  background: rgba(133, 199, 107, 0.14);
  box-shadow: inset 3px 0 0 #85c76b;
}
.ecu-server-dd-option-name {
  flex: 0 1 auto;
  min-width: 0;
  font-weight: 400 !important;
  text-shadow: none !important;
  white-space: nowrap;
}
.ecu-server-dd-option-events {
  flex: 1 1 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: 0;
}
.ecu-server-dd-event {
  flex: 0 0 auto;
  padding: 2px 6px;
  border: 1px solid rgba(133, 199, 107, 0.45);
  background: rgba(133, 199, 107, 0.12);
  color: #b6e3a4;
  font-size: 13px;
  line-height: 1.2;
  font-weight: 400 !important;
  text-shadow: none !important;
  white-space: nowrap;
  max-width: 7.5em;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ecu-server-dd-event.is-live {
  border-color: #85c76b;
  color: #b6e3a4;
}
.ecu-server-dd-event-more {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.65);
  font-variant-numeric: tabular-nums;
}
.ecu-server-dd-option-players {
  flex: 0 0 auto;
  color: #85c76b;
  font-variant-numeric: tabular-nums;
  font-size: 16px;
  font-weight: 400 !important;
  text-shadow: none !important;
}
.ecu-server-dd-empty {
  padding: 14px;
  color: #888;
  font-size: 16px;
  text-align: center;
}

/* Hide stock TOGGLE — strip shows chars + servers together.
   Keep .disconnected — that is the connection-lost reload button. */
${STOCK_BOTTOM_TOGGLE_HIDE} {
  display: none !important;
}

/* Narrow viewport: fold Follow/Bag/Command into the chip strip row */
@media (max-width: 900px) {
  .ecu-chrome-stack {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
    align-items: stretch;
    gap: 4px;
  }
  .ecu-actions {
    flex: 0 0 auto;
    align-self: stretch;
    padding: 4px;
    gap: 4px;
    height: 68px;
    min-height: 68px;
    box-sizing: border-box;
  }
  .ecu-btn {
    min-width: 64px;
    min-height: 28px;
    height: 28px;
    padding: 0 10px;
    font-size: 14px;
  }
  .ecu-btn-icon-only {
    min-width: 32px !important;
    width: 32px;
    height: 32px !important;
    min-height: 32px !important;
    padding: 0 !important;
  }
  .ecu-chrome {
    flex: 1 1 auto;
    min-width: 0;
  }
  .charactersui.charactersuic {
    max-width: min(62vw, 640px);
  }
}

/* Party roster: Show/Buffs mode chips (gold WC family). */
.ecu-roster {
  position: relative;
}
/* Overlay on hover — no reserved row (same idea as meter chrome-on-hover). */
.ecu-roster-toolbar {
  position: absolute;
  top: 2px;
  right: 2px;
  z-index: 8;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
  max-width: calc(100% - 4px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.1s ease;
}
.ecu-roster:hover .ecu-roster-toolbar,
.ecu-roster:focus-within .ecu-roster-toolbar,
.ecu-roster.is-layout-edit .ecu-roster-toolbar {
  opacity: 1;
  pointer-events: auto;
}
@media (hover: none) {
  .ecu-roster-toolbar {
    opacity: 1;
    pointer-events: auto;
  }
}
.ecu-roster-buffs {
  cursor: pointer;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 1px 7px;
  min-height: 20px;
  line-height: 1.2;
  border: 1px solid #886;
  border-radius: 0;
  background: rgba(30, 30, 20, 0.92);
  color: #ffe08a;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
  transition: background 0.1s ease, border-color 0.1s ease, color 0.1s ease;
}
.ecu-roster-buffs:hover {
  background: rgba(50, 42, 22, 0.96);
  border-color: #aa8;
  color: #ffe9a8;
}
.ecu-roster-buffs:active {
  background: rgba(40, 34, 18, 0.96);
}
.ecu-roster-buffs-k {
  color: rgba(255, 224, 138, 0.72);
  letter-spacing: 0.02em;
}
.ecu-roster-buffs-sep {
  color: rgba(255, 224, 138, 0.45);
  user-select: none;
}
.ecu-roster-buffs-v {
  color: #ffe08a;
  letter-spacing: 0.03em;
}
.ecu-roster-buffs:hover .ecu-roster-buffs-k,
.ecu-roster-buffs:hover .ecu-roster-buffs-v {
  color: #ffe9a8;
}
/* Layout-edit body is click-through — keep Show/Buffs usable. */
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-panel-body .ecu-roster-buffs {
  pointer-events: auto !important;
  z-index: 8;
}
.ecu-roster-singles {
  min-width: 0;
}
.ecu-roster-party.is-solo .ecu-roster-party-hd {
  margin-bottom: 2px;
}

/* Tablet / phone — larger hit targets (Edge/Firefox Android, Safari iOS) */
@media (pointer: coarse), (max-width: 1100px) {
  .ecu-btn {
    min-width: 88px !important;
    min-height: 44px !important;
    height: 44px !important;
    padding: 0 16px !important;
    font-size: 16px !important;
  }
  .ecu-btn-icon-only {
    min-width: 44px !important;
    width: 44px !important;
    height: 44px !important;
    min-height: 44px !important;
    padding: 0 !important;
  }
  .ecu-btn-icon {
    width: 22px;
    height: 22px;
  }
  .ecu-actions {
    min-height: 56px;
    height: auto;
    padding: 6px 8px;
    gap: 8px;
  }
  .ecu-chrome {
    min-height: 76px;
    height: 76px;
  }
  .ecu-char {
    padding: 0 14px 0 8px;
    gap: 12px;
  }
  .ecu-char-sprite {
    width: 52px;
    height: 52px;
  }
  .ecu-char-name {
    font-size: 18px;
  }
  .ecu-server-dd-trigger {
    min-width: 200px;
    padding: 0 18px;
  }
}
#comm-ui.comm-ui-touch .comm-pos-panel button,
#comm-ui[data-viewport="tablet"] .comm-pos-panel button,
#comm-ui[data-viewport="phone"] .comm-pos-panel button {
  min-height: 32px;
}
/* Page dots keep an 8px visual; hit area is ::after — do not stretch to 32px. */
#comm-ui.comm-ui-touch .comm-pos-panel button.ecu-chat-server-dots__dot,
#comm-ui.comm-ui-touch .comm-pos-panel button.ecu-peer-page-dots__dot,
#comm-ui[data-viewport="tablet"] .comm-pos-panel button.ecu-chat-server-dots__dot,
#comm-ui[data-viewport="tablet"] .comm-pos-panel button.ecu-peer-page-dots__dot,
#comm-ui[data-viewport="phone"] .comm-pos-panel button.ecu-chat-server-dots__dot,
#comm-ui[data-viewport="phone"] .comm-pos-panel button.ecu-peer-page-dots__dot {
  min-height: 8px;
  min-width: 8px;
  height: 8px;
  width: 8px;
  padding: 0;
}
/* Layout edit: click through panel content to reach overlapping drag chrome.
 * .comm-pos-interactive (meters / Layout toggles) keeps body hits so
 * controls + corner resize grips stay usable while arranging. */
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-interactive) .comm-pos-panel-body,
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-interactive) .comm-pos-panel-body *,
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-interactive) .comm-pos-hidden-body,
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-interactive) .comm-pos-hidden-body * {
  pointer-events: none;
}
/* Corner grips always receive hits — even if nested under a click-through body. */
#comm-ui .comm-pos-panel.comm-pos-editing .ecu-meter-resize,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-resize,
#comm-ui .comm-pos-panel.comm-pos-movable .ecu-meter-resize,
#comm-ui .comm-pos-panel.comm-pos-movable .comm-pos-resize {
  pointer-events: auto !important;
}
/* Details: large window numbers while left-hold dragging (~1s).
 * Prefer .comm-snap-guide (LAYOUT_GUIDE_OVERLAY_Z) so numbers sit above panels;
 * in-panel fallback keeps inset:0 for legacy mounts. */
#comm-ui .comm-pos-window-id {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 1;
  font-size: clamp(48px, 55%, 120px);
  font-weight: 800;
  line-height: 1;
  color: #ff9a28;
  text-shadow:
    0 0 2px #000,
    0 2px 8px rgba(0, 0, 0, 0.85),
    0 0 24px rgba(255, 140, 20, 0.35);
  font-variant-numeric: tabular-nums;
  user-select: none;
}
#comm-ui .comm-pos-panel > .comm-pos-window-id {
  inset: 0;
}
/* HUD shells pass clicks through transparent box area (map / game underlay). */
#comm-ui .comm-pos-panel.comm-pos-fill > .comm-pos-panel-body,
#comm-ui .comm-pos-panel:not(.comm-pos-buffInfo):not(.comm-pos-itemInfo) > .comm-pos-panel-body-frame {
  pointer-events: auto;
}
/* Auto-size panels (paperdoll, bag): shell is click-through — content opts in. */
#comm-ui .comm-pos-paperdoll > .comm-paperdoll,
#comm-ui .comm-pos-bag .comm-bag-panel,
#comm-ui .comm-pos-bag #bottomleftcorner {
  pointer-events: auto;
}
/* Tip panels: never let a saved/leftover body frame eat map or paperdoll clicks. */
#comm-ui .comm-pos-panel.comm-pos-buffInfo,
#comm-ui .comm-pos-panel.comm-pos-itemInfo,
#comm-ui .comm-pos-panel.comm-pos-buffInfo > .comm-pos-panel-body,
#comm-ui .comm-pos-panel.comm-pos-itemInfo > .comm-pos-panel-body,
#comm-ui .comm-pos-panel.comm-pos-buffInfo > .comm-pos-panel-body-frame,
#comm-ui .comm-pos-panel.comm-pos-itemInfo > .comm-pos-panel-body-frame {
  pointer-events: none !important;
}
#comm-ui .comm-pos-panel.comm-pos-buffInfo .comm-info-dialog-panel,
#comm-ui .comm-pos-panel.comm-pos-itemInfo .comm-info-dialog-panel {
  pointer-events: none;
}
#comm-ui .comm-pos-panel.comm-pos-buffInfo .comm-info-dialog-panel[data-ecu-info-open="1"],
#comm-ui .comm-pos-panel.comm-pos-itemInfo .comm-info-dialog-panel[data-ecu-info-open="1"] {
  pointer-events: auto;
}
/* Tip close lives in window chrome — hide duplicate stock × in adopted hosts. */
#comm-ui .ecu-info-dialog-adopted .ecu-dialog-close {
  display: none !important;
}
#comm-ui .comm-pos-panel .ecu-chip,
#comm-ui .comm-pos-panel .ecu-roster-buffs,
#comm-ui .comm-pos-panel .ecu-server-info,
#comm-ui .comm-pos-panel .ecu-map-info {
  pointer-events: auto;
}
/* Fill-frame HUD (Mail, Instance, Timeline, …): clip inside the body so
 * above-frame arrange chrome (drag / lock / ×) is not swallowed. */
#comm-ui .comm-pos-panel.comm-pos-fill {
  overflow: visible !important;
  display: flex;
  flex-direction: column;
}
#comm-ui .comm-pos-panel.comm-pos-fill > .comm-pos-panel-body {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow: hidden;
}
/* Hug shells with a saved frame (Command with autosize off, …): scroll in the
 * body so Alt outline matches the frame instead of spilling content past it. */
#comm-ui .comm-pos-panel > .comm-pos-panel-body-frame {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  box-sizing: border-box;
}
#comm-ui .comm-snap-guide .comm-pos-window-id {
  inset: auto;
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-edit-header,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-edit-header *,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-panel-close,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-anchor-pad,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-anchor-pad button,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-ungroup,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-lock,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-wc,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-wc *,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-window-chrome,
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-window-chrome * {
  pointer-events: auto;
}
${CHROME_ARRANGE_CSS}
/* Layout edit: subtle hover highlight on interactive chrome (header / × / anchor). */
#comm-ui .comm-pos-panel.comm-pos-editing {
  transition: box-shadow 0.12s ease;
}
#comm-ui .comm-pos-panel.comm-pos-editing:has(
  .comm-pos-edit-header:hover,
  .comm-pos-edit-header:active,
  .comm-pos-panel-close:hover,
  .comm-pos-anchor-pad:hover
) {
  box-shadow:
    0 0 0 1px rgba(255, 224, 138, 0.48),
    0 0 14px rgba(255, 220, 100, 0.13);
}
#comm-ui .comm-pos-panel.comm-pos-editing.comm-pos-hidden:has(
  .comm-pos-edit-header:hover,
  .comm-pos-edit-header:active
) {
  box-shadow:
    0 0 0 1px rgba(170, 170, 170, 0.42),
    0 0 12px rgba(130, 130, 130, 0.1);
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-edit-header {
  transition: background 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
}
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-hidden) .comm-pos-edit-header:hover,
#comm-ui .comm-pos-panel.comm-pos-editing:not(.comm-pos-hidden) .comm-pos-edit-header:active {
  background: rgba(52, 48, 24, 0.96) !important;
  border-color: #bba86a !important;
  box-shadow: inset 0 1px 0 rgba(255, 245, 200, 0.08);
}
#comm-ui .comm-pos-panel.comm-pos-editing.comm-pos-hidden .comm-pos-edit-header:hover,
#comm-ui .comm-pos-panel.comm-pos-editing.comm-pos-hidden .comm-pos-edit-header:active {
  background: rgba(42, 42, 42, 0.96) !important;
  border-color: #888 !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-panel-close {
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-panel-close:hover {
  border-color: #baa !important;
  background: rgba(35, 32, 18, 0.95) !important;
  color: #ffe08a !important;
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-anchor-pad button {
  transition: background 0.12s ease, border-color 0.12s ease;
}
#comm-ui .comm-pos-panel.comm-pos-editing .comm-pos-anchor-pad button:not([aria-pressed="true"]):hover {
  border-color: #998 !important;
  background: rgba(35, 32, 18, 0.95) !important;
  color: #ddd !important;
}
#comm-ui .comm-pos-command {
  pointer-events: auto;
}
#comm-ui[data-viewport="phone"] .comm-pos-combat,
#comm-ui[data-viewport="phone"] .comm-pos-bag,
#comm-ui[data-viewport="phone"] .comm-pos-command {
  max-width: 96vw;
}

/* HUD / generic PositionedPanel corner grips (layout edit + unlocked play). */
#comm-ui .comm-pos-resize {
  display: none;
  position: absolute;
  right: 1px;
  bottom: 1px;
  width: 18px;
  height: 18px;
  cursor: nwse-resize;
  z-index: 12;
  pointer-events: auto;
  touch-action: none;
  background:
    linear-gradient(135deg, transparent 52%, #8b9bb0 52%, #8b9bb0 58%, transparent 58%),
    linear-gradient(135deg, transparent 68%, #8b9bb0 68%, #8b9bb0 74%, transparent 74%),
    linear-gradient(135deg, transparent 84%, #8b9bb0 84%, #8b9bb0 90%, transparent 90%);
  opacity: 0.9;
}
#comm-ui .comm-pos-resize.comm-pos-resize-left {
  right: auto;
  left: 1px;
  cursor: nesw-resize;
  transform: scaleX(-1);
}
#comm-ui .comm-pos-panel.comm-pos-editing > .comm-pos-resize,
#comm-ui .comm-pos-panel.comm-pos-movable > .comm-pos-resize {
  display: block;
}
/* Meters own .ecu-meter-resize — hide generic grips on meter frames. */
#comm-ui .comm-pos-panel.ecu-meter-frame > .comm-pos-resize {
  display: none !important;
}

/* Thin dark scrollbars — #comm-ui panels + enhancer chrome outside it.
   Touch scrolling is unchanged (overflow / -webkit-overflow-scrolling stay). */
#comm-ui,
#comm-ui *,
.ecu-chrome-stack,
.ecu-chrome-stack *,
.charactersui.charactersuic,
.ecu-server-dd-menu,
.comm-bag-ctx,
.MarketPanel-giveawayPop,
#bottomleftcorner,
#ecu-buff-dialog,
#ecu-item-dialog,
#topleftcorner {
  scrollbar-width: thin;
  scrollbar-color: #7a7048 #161616;
}
#comm-ui::-webkit-scrollbar,
#comm-ui *::-webkit-scrollbar,
.ecu-chrome-stack::-webkit-scrollbar,
.ecu-chrome-stack *::-webkit-scrollbar,
.charactersui.charactersuic::-webkit-scrollbar,
.ecu-server-dd-menu::-webkit-scrollbar,
.comm-bag-ctx::-webkit-scrollbar,
.MarketPanel-giveawayPop::-webkit-scrollbar,
#bottomleftcorner::-webkit-scrollbar,
#ecu-buff-dialog::-webkit-scrollbar,
#ecu-item-dialog::-webkit-scrollbar,
#topleftcorner::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}
#comm-ui::-webkit-scrollbar-track,
#comm-ui *::-webkit-scrollbar-track,
.ecu-chrome-stack::-webkit-scrollbar-track,
.ecu-chrome-stack *::-webkit-scrollbar-track,
.charactersui.charactersuic::-webkit-scrollbar-track,
.ecu-server-dd-menu::-webkit-scrollbar-track,
.comm-bag-ctx::-webkit-scrollbar-track,
.MarketPanel-giveawayPop::-webkit-scrollbar-track,
#bottomleftcorner::-webkit-scrollbar-track,
#ecu-buff-dialog::-webkit-scrollbar-track,
#ecu-item-dialog::-webkit-scrollbar-track,
#topleftcorner::-webkit-scrollbar-track {
  background: #161616;
  border-radius: 0;
}
#comm-ui::-webkit-scrollbar-thumb,
#comm-ui *::-webkit-scrollbar-thumb,
.ecu-chrome-stack::-webkit-scrollbar-thumb,
.ecu-chrome-stack *::-webkit-scrollbar-thumb,
.charactersui.charactersuic::-webkit-scrollbar-thumb,
.ecu-server-dd-menu::-webkit-scrollbar-thumb,
.comm-bag-ctx::-webkit-scrollbar-thumb,
.MarketPanel-giveawayPop::-webkit-scrollbar-thumb,
#bottomleftcorner::-webkit-scrollbar-thumb,
#ecu-buff-dialog::-webkit-scrollbar-thumb,
#ecu-item-dialog::-webkit-scrollbar-thumb,
#topleftcorner::-webkit-scrollbar-thumb {
  background: #6e6640;
  border: 1px solid #3a3828;
  border-radius: 0;
}
#comm-ui::-webkit-scrollbar-thumb:hover,
#comm-ui *::-webkit-scrollbar-thumb:hover,
.ecu-chrome-stack::-webkit-scrollbar-thumb:hover,
.ecu-chrome-stack *::-webkit-scrollbar-thumb:hover,
.charactersui.charactersuic::-webkit-scrollbar-thumb:hover,
.ecu-server-dd-menu::-webkit-scrollbar-thumb:hover,
.comm-bag-ctx::-webkit-scrollbar-thumb:hover,
.MarketPanel-giveawayPop::-webkit-scrollbar-thumb:hover,
#bottomleftcorner::-webkit-scrollbar-thumb:hover,
#ecu-buff-dialog::-webkit-scrollbar-thumb:hover,
#ecu-item-dialog::-webkit-scrollbar-thumb:hover,
#topleftcorner::-webkit-scrollbar-thumb:hover {
  background: #9a8840;
}
#comm-ui::-webkit-scrollbar-corner,
#comm-ui *::-webkit-scrollbar-corner,
.ecu-chrome-stack::-webkit-scrollbar-corner,
.ecu-chrome-stack *::-webkit-scrollbar-corner,
.charactersui.charactersuic::-webkit-scrollbar-corner,
.ecu-server-dd-menu::-webkit-scrollbar-corner,
.comm-bag-ctx::-webkit-scrollbar-corner,
.MarketPanel-giveawayPop::-webkit-scrollbar-corner,
#bottomleftcorner::-webkit-scrollbar-corner,
#ecu-buff-dialog::-webkit-scrollbar-corner,
#ecu-item-dialog::-webkit-scrollbar-corner,
#topleftcorner::-webkit-scrollbar-corner {
  background: #161616;
}

/* Enhanced phone chrome — Material dock owns Character + Server; hide strip. */
html.ecu-phone-dock-on #bottom {
  padding-left: 0;
  padding-right: 0;
  padding-bottom: 0;
  /* Below #comm-ui (260) — empty overlay is pointer-events:none so dock
   * chips still receive hits; above desktop #bottom (201). */
  z-index: 230;
}
/* Character chips + server dropdown live on the dock — drop the duplicate stack. */
html.ecu-phone-dock-on .ecu-chrome-stack {
  display: none !important;
}
/* Slim party roster on phone — no desktop 480px width. */
html.ecu-phone-dock-on .ecu-roster {
  max-width: min(100vw - 12px, 360px);
}
/* Show/Buffs in-flow on phone — absolute overlay ate chip headers. */
html.ecu-phone-dock-on .ecu-roster-toolbar,
#comm-ui[data-viewport="phone"] .ecu-roster-toolbar {
  position: static;
  opacity: 1;
  pointer-events: auto;
  justify-content: flex-start;
  margin: 0 0 4px;
  max-width: 100%;
}
/* Players page unit frames — clear dock, full bleed. */
/* Phone map: target unit card occludes playfield + sheets — use map tap / Players. */
#comm-ui[data-viewport="phone"] [data-panel="targetFrame"],
#comm-ui[data-viewport="phone"] .comm-pos-targetFrame {
  display: none !important;
}
#comm-ui[data-viewport="phone"] .comm-pos-playerFrame,
#comm-ui[data-viewport="phone"] .comm-pos-targetFrame {
  max-width: calc(100vw - 16px);
}
#comm-ui[data-viewport="phone"] .comm-pos-playerFrame {
  z-index: 28;
}
#comm-ui[data-viewport="phone"] .comm-pos-targetFrame {
  z-index: 29;
}
#comm-ui[data-viewport="phone"] .comm-pos-players {
  z-index: 24;
  max-width: calc(100vw - 12px);
}
html.ecu-phone-dock-on .ecu-meter-shell {
  max-width: calc(100vw - 16px);
}
html.ecu-phone-dock-on .ecu-actions {
  justify-content: flex-start;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  max-width: 100%;
  width: 100%;
  padding: 2px 0 4px;
  gap: 6px;
  scrollbar-width: none;
}
html.ecu-phone-dock-on .ecu-actions::-webkit-scrollbar {
  display: none;
}
html.ecu-phone-dock-on .ecu-chrome {
  width: 100%;
  max-width: 100%;
  justify-content: flex-start;
  background: rgba(43, 41, 48, 0.92);
  border-radius: 16px;
  padding: 6px 8px;
  box-sizing: border-box;
}
html.ecu-phone-dock-on .charactersui.charactersuic {
  max-width: 100%;
}
/* Phone home: stock topleft (locks / hamburger / empty frost) is clutter —
   Apps + shade cover those actions. Keep adopted buff/item hosts. */
html.ecu-phone-dock-on #topleftcorner:not(.ecu-info-slot-host) {
  display: none !important;
}
html.ecu-phone-dock-on #toprightcorner,
html.ecu-phone-dock-on #topui,
html.ecu-phone-dock-on #topmid {
  display: none !important;
}
/* Action icon row duplicates the dock + Apps drawer — drop it on phone. */
html.ecu-phone-dock-on .ecu-actions {
  display: none !important;
}
html.ecu-phone-dock-on .ecu-chrome-stack {
  padding-top: 6px;
  gap: 0;
}
`;
  document.head.append(style);
}
