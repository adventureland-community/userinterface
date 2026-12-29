import { CHARACTER_DOLL_STYLES } from './components/CharacterDoll/styles';
import { CHARACTER_HUD_STYLES } from './components/CharacterHud/styles';
import { HEAL_PLUSES_STYLES } from './components/HealPluses/styles';
import { NAME_ROW_STYLES } from './components/NameRow/styles';
import { PAPERDOLL_BARS_STYLES } from './components/PaperdollBars/styles';
import { PLATE_BAR_STYLES } from './components/PlateBar/styles';
import { PLATE_FACE_STYLES } from './components/PlateFace/styles';
import { PORTRAIT_STYLES } from './components/Portrait/styles';
import { UNIT_VITALS_STYLES } from './components/UnitVitals/styles';
import { VERSUS_TITLE_STYLES } from './components/VersusTitle/styles';
import { HUD_STYLES } from './hudStyles';
import { PANEL_STYLES } from './panelStyles';

const THEME = 'html[data-ecu-theme="cow-retro"]';

const PALETTE = `
${THEME} {
  --cow-ink: #0b0d10;
  --cow-panel: rgb(21 24 29 / 0.94);
  --cow-accent: #e6ff3c;
  --cow-neon: #f6ff00;
  --cow-monster: #ff4f6d;
  --cow-hp-fill: linear-gradient(90deg, #00ff47, #b4f51a 60%, #f4ff00);
  --cow-mp-fill: linear-gradient(90deg, #a9a6ff, #f2b5dc);
  --cow-xp-fill: linear-gradient(90deg, #ff9d2e, #ffe14a);
  --ecu-chart-bg: #0b0d10;
  /* streetwear shapes: two soft corners and two hard ones, a black zine edge, a hard drop */
  /* every corner the same: the user did not want soft and hard ones mixed */
  --cow-round: 18px;
  --cow-corner: var(--cow-round);
  --cow-corner-sm: 12px;
  --cow-zine: 0 0 0 2px #000, inset 0 0 0 1px rgb(255 255 255 / 0.1), 6px 6px 0 rgb(0 0 0 / 0.45);
  --cow-zine-sm: 0 0 0 2px #000, 4px 4px 0 rgb(0 0 0 / 0.45);
  /* pills get the black ring only: the user did not like a drop under them */
  --cow-ring: 0 0 0 2px #000;
  --cow-dots: radial-gradient(rgb(255 255 255 / 0.045) 1px, transparent 1.6px) 0 0 / 6px 6px;
}
`;

// ECU sets every element to normal with !important, so inheriting is not enough
const FONT_WEIGHT = `
${THEME} #comm-ui .cow-unit-vitals,
${THEME} #comm-ui .cow-unit-vitals *,
${THEME} #comm-ui .cow-versus *,
${THEME} .cow-character-hud,
${THEME} .cow-character-hud *,
${THEME} .ecu-server-dd-trigger *,
${THEME} #comm-ui .ecu-roster-party-name {
  font-weight: var(--ecu-theme-font-weight) !important;
}
`;

/** The strip's own box gives way to the squad plate, and its slots touch */
const CHARACTER_STRIP = `
${THEME} .ecu-chrome {
  align-items: flex-end;
  height: auto;
  min-height: 0;
  background: none;
  border: 0;
}
${THEME} .ecu-strip-sep { display: none; }
${THEME} #bottom .charactersuic {
  align-items: flex-end;
  gap: 0;
  max-width: min(84vw, 1180px);
  /* the slanted plate reaches out of its slots on the left, and the foot below */
  padding: 0 4px 22px 26px;
}
${THEME} .ecu-char {
  display: block;
  height: auto;
  max-width: none;
  padding: 0;
  overflow: visible;
  background: none;
  box-shadow: none;
}
${THEME} .ecu-char:hover,
${THEME} .ecu-char.is-active { background: none; box-shadow: none; }
${THEME} .ecu-char:hover { filter: brightness(1.2); }
${THEME} .ecu-server-dd { height: 38px; margin-bottom: 22px; }
${THEME} .ecu-server-dd-trigger { min-width: 150px; padding: 0 14px; background: #000; border-radius: 999px; }
${THEME} .ecu-server-dd-trigger:hover { background: #23262c; }
${THEME} .ecu-server-dd.is-open .ecu-server-dd-trigger { background: #23262c; box-shadow: none; }
${THEME} .ecu-server-dd-meta { flex-direction: row; align-items: baseline; gap: 8px; }
${THEME} .ecu-server-dd-name { font-size: 17px; }
${THEME} .ecu-server-dd-sub { color: var(--cow-accent); font-size: 14px; }
`;

/** Round icon discs in one capsule tray; the strip keeps the slant */
const ACTION_BAR = `
${THEME} .ecu-actions {
  padding: 5px 7px;
  background: var(--cow-dots), var(--cow-ink);
  border: 0;
  border-radius: 999px;
  box-shadow: var(--cow-ring);
}
${THEME} .ecu-btn {
  background: #23262c;
  border: 0;
  border-radius: 999px;
  box-shadow: inset 0 0 0 2px #3a3d45 !important;
}
${THEME} .ecu-btn:hover { background: #33363d; box-shadow: inset 0 0 0 2px #fff !important; }
${THEME} .ecu-btn.is-on {
  background: var(--cow-accent);
  color: var(--cow-ink);
  box-shadow: inset 0 0 0 2px #000 !important;
}
`;

// inline styles are only beaten by !important
const PANELS = `
${THEME} .ecu-map-info,
${THEME} .comm-pos-threat,
${THEME} .comm-bag-panel,
${THEME} .comm-mail,
${THEME} .comm-mail__chrome,
${THEME} .ecu-chat,
${THEME} .ecu-chat-sidebar,
${THEME} .MarketPanel,
${THEME} .BankPanel,
${THEME} .ecu-settings-modal,
${THEME} .ecu-meter-body,
${THEME} .ecu-farm__chip,
${THEME} .ecu-farm__kills,
${THEME} .ecu-farm__gold-band,
${THEME} .ecu-server-dd-menu,
${THEME} .ecu-cooltip {
  background: var(--cow-panel) !important;
  border-color: transparent !important;
  border-radius: 0;
}
${THEME} .comm-threat-table { border-color: transparent !important; }
${THEME} .comm-bag-panel,
${THEME} .comm-mail,
${THEME} .ecu-chat,
${THEME} .MarketPanel,
${THEME} .BankPanel,
${THEME} .ecu-settings-modal {
  background: var(--cow-dots), var(--cow-panel) !important;
  border-radius: var(--cow-corner) !important;
  box-shadow: var(--cow-zine) !important;
}
/* the sidebar is the chat's left edge, so it takes the window's left corners */
${THEME} .ecu-chat-sidebar { border-radius: var(--cow-round) 0 0 var(--cow-round) !important; }
${THEME} .ecu-cooltip,
${THEME} .ecu-server-dd-menu { border-radius: var(--cow-corner-sm) !important; box-shadow: var(--cow-zine-sm) !important; }
/* the control strip: pills, whose own colours still say Paused and Layout on */
${THEME} .comm-pos-toggles button {
  border-radius: 999px !important;
  box-shadow: var(--cow-ring) !important;
  font-family: var(--ecu-theme-font), pixel, sans-serif !important;
  font-weight: var(--ecu-theme-font-weight) !important;
}
/* room between the pills, which the strip sets inline */
${THEME} .comm-pos-toggles div:has(> button) { gap: 10px !important; }
${THEME} .comm-pos-toggles button:hover { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--cow-accent) !important; }
/* headings are tags, as in the panels; the rows under the Aggro one are pills */
/* a heading: a plate slanted on the left and round on the right, the name in italic small caps */
/* the pill from 12px on; a slanted plate with round corners makes the left end */
${THEME} .ecu-roster-party-name {
  position: relative;
  isolation: isolate;
  padding: 2px 12px !important;
  background: linear-gradient(var(--cow-ink), var(--cow-ink)) 12px 0 / calc(100% - 12px) 100% no-repeat !important;
  border-radius: 0 999px 999px 0;
  font-style: italic;
  font-variant: small-caps;
}
${THEME} .ecu-roster-party-name::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 4px;
  width: 28px;
  z-index: -1;
  background: var(--cow-ink);
  border-radius: 6px;
  transform: skewX(-20deg);
}
${THEME} .ecu-roster-party-name.is-party::after {
  content: " \\00B7  party";
  color: #9aa3ad;
  font-style: normal;
  font-variant: normal;
}
${THEME} .ecu-enemies-more {
  background: var(--cow-ink) !important;
  border-radius: 999px;
  box-shadow: var(--cow-ring);
  color: #c9ccd2 !important;
}

/* headings in the accent, the chosen one of several filled with it */
${THEME} .ecu-roster-party-name,
${THEME} .ecu-settings-pane-title,
${THEME} .ecu-settings-sec,
${THEME} .BankPanel-title,
${THEME} .ecu-cooltip h4 { color: var(--cow-accent) !important; }
/* a long description wraps to the width of the lines around it, instead of stretching the tip */
${THEME} .ecu-cooltip:not(.is-item-tip) .ecu-cooltip-foot { width: 0; min-width: 100%; }
${THEME} .ecu-settings-sec { border-color: rgb(230 255 60 / 0.3); }
${THEME} .ecu-settings-nav-btn[aria-pressed="true"],
${THEME} .ecu-settings-nav-sub.is-active,
${THEME} .ecu-settings-seg button.is-on {
  background: var(--cow-accent);
  border-color: var(--cow-accent);
  border-radius: 999px;
  color: var(--cow-ink);
}
${THEME} .ecu-settings-nav-btn[aria-pressed="true"] .ecu-settings-nav-count { color: inherit; }
${THEME} .ecu-settings-nav-sub:hover { background: #33363d; color: var(--cow-accent); }
${THEME} .ecu-settings-seg { gap: 2px; padding: 2px; background: #000; border: 0; border-radius: 999px; }
${THEME} .ecu-settings-seg button { border-radius: 999px; }
${THEME} .ecu-settings-seg button + button { border-left: 0; }
${THEME} .ecu-settings-nav-sub,
${THEME} .ecu-settings-search,
${THEME} .ecu-settings-reset,
${THEME} .ecu-settings-tag { border-radius: 999px; }
${THEME} .ecu-settings-reset:not(.is-danger) { background: #23262c; border-color: transparent; }
${THEME} .ecu-settings-reset:not(.is-danger):hover:enabled { background: #33363d; }
${THEME} .ecu-settings-row input[type="checkbox"] { accent-color: var(--cow-accent); }
${THEME} .ecu-roster-buffs { background: #000; border-color: transparent; color: var(--cow-accent); }
${THEME} .ecu-roster-buffs .ecu-roster-buffs-v { color: var(--cow-accent); }

${THEME} #comm-ui,
${THEME} #comm-ui *,
${THEME} .ecu-server-dd-menu {
  scrollbar-color: rgb(230 255 60 / 0.6) rgb(11 13 16 / 0.6);
}
${THEME} #comm-ui *::-webkit-scrollbar-track { background: rgb(11 13 16 / 0.6); }
${THEME} #comm-ui *::-webkit-scrollbar-thumb { background: rgb(230 255 60 / 0.6); border: 0; }
`;

export const STYLES = [
  PALETTE,
  FONT_WEIGHT,
  PORTRAIT_STYLES,
  PLATE_BAR_STYLES,
  HEAL_PLUSES_STYLES,
  PLATE_FACE_STYLES,
  NAME_ROW_STYLES,
  UNIT_VITALS_STYLES,
  PAPERDOLL_BARS_STYLES,
  CHARACTER_HUD_STYLES,
  CHARACTER_DOLL_STYLES,
  VERSUS_TITLE_STYLES,
  CHARACTER_STRIP,
  ACTION_BAR,
  PANELS,
  PANEL_STYLES,
  HUD_STYLES,
].join('\n');
