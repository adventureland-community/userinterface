import { EFFECT_FADE_MS, TEXT_OUTLINE } from './const/styles';

const THEME = 'html[data-ecu-theme="cow-retro"]';

// inline styles are only beaten by !important

const UNIT_FRAMES = `
${THEME} #comm-ui:not([data-viewport="phone"]) .comm-pos-playerFrame,
${THEME} #comm-ui:not([data-viewport="phone"]) .comm-pos-targetFrame {
  min-width: min(400px, 45vw) !important;
}
/* three party columns with portraits are wider than ECU's plain ones */
${THEME} .comm-pos-players { max-width: min(648px, 100vw) !important; }
`;

/** Buffs, debuffs, fear and crowd control, aggro counts */
const EFFECTS = `
/*
 * An effect is a round tile in a ring that runs out, with an arrow up for a buff and down for a
 * debuff. 32px wide around a 22px icon: THEMED_FX_PITCH in Players.ts counts on it.
 */
${THEME} .comm-fx-row { min-height: 0 !important; overflow: visible !important; }
/* registered, or EffectIcon could not animate it */
@property --fx-left { syntax: "<number>"; inherits: true; initial-value: 1; }
${THEME} .comm-fx-icon {
  padding-right: 2px;
  overflow: visible !important;
  animation: cow-fx-in ${EFFECT_FADE_MS}ms ease-out;
}
${THEME} .comm-fx-icon.is-leaving {
  animation: cow-fx-out ${EFFECT_FADE_MS}ms ease-in forwards;
  pointer-events: none !important;
}
/* the margin takes back the icon's own width and gap, so its neighbours slide instead of jump */
@keyframes cow-fx-in { from { opacity: 0; scale: 0.4; margin-right: calc(-13px - var(--fx-size)); } }
@keyframes cow-fx-out { to { opacity: 0; scale: 0.4; margin-right: calc(-13px - var(--fx-size)); } }
@media (prefers-reduced-motion: reduce) {
  ${THEME} .comm-fx-icon { animation: none; }
  ${THEME} .comm-fx-icon.is-leaving { display: none !important; }
}
/* the tooltip has the exact time */
${THEME} .comm-fx-row .comm-fx-ms,
${THEME} .comm-fx-icon [class*="skidloader"] { display: none !important; }
${THEME} .comm-fx-icon img { opacity: 1 !important; }
${THEME} .comm-fx-icon > div:first-child > div {
  border: 1px solid transparent !important;
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--cow-ink);
  background:
    radial-gradient(closest-side, #000 calc(100% - 3px), transparent calc(100% - 2.5px)) border-box,
    conic-gradient(#ff9d1e calc(var(--fx-left, 1) * 1turn), #47484c 0) border-box !important;
}
/* the client's own box in it, and the icon in that */
${THEME} .comm-fx-icon > div:first-child > div > div[style*="overflow"] {
  inset: 0 !important;
  display: grid;
  place-items: center;
  padding: 0 !important;
  border: 0 !important;
  background: none !important;
}
${THEME} .comm-fx-icon > div:first-child > div > div[style*="overflow"] > div { clip-path: circle(55%); }
/* the arrow, over a larger one in black as its outline */
${THEME} .comm-fx-icon::before {
  content: "";
  position: absolute;
  z-index: 1;
  top: -3px;
  right: -3px;
  width: 16px;
  height: 13px;
  background: var(--cow-ink);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}
${THEME} .comm-fx-icon::after {
  content: "";
  position: absolute;
  z-index: 1;
  top: 0;
  right: 0;
  width: 10px;
  height: 8px;
  background: #35e04a;
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}
${THEME} .comm-fx-icon.is-debuff::before { top: -2px; clip-path: polygon(0 0, 100% 0, 50% 100%); }
${THEME} .comm-fx-icon.is-debuff::after {
  background: var(--cow-monster);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
/* stacks or burn damage: centered, as a wide font makes it wider than its icon */
${THEME} .comm-fx-icon .iqui.is-compact {
  right: auto;
  bottom: -2px;
  left: 50%;
  padding: 0 1px;
  background: #000;
  border: 0;
  border-radius: 4px;
  font-size: 11px;
  transform: translateX(-50%);
}
/* as tall and as round as the icons beside it */
${THEME} .comm-fx-overflow {
  min-width: 30px !important;
  height: 30px !important;
  padding: 0 3px;
  background: #000 !important;
  border: 0 !important;
  border-radius: 15px;
  color: var(--cow-accent) !important;
  font-size: 12px !important;
}
/* all effects of a row, on hover over its +N */
/* right under the tooltip its icons open */
${THEME} .comm-fx-tip { z-index: 9999; min-width: 0; max-width: 300px; pointer-events: auto; }
${THEME} .comm-fx-tip section + section { margin-top: 10px; }
${THEME} .comm-fx-tip__icons { display: flex; flex-wrap: wrap; gap: 8px; }
/* without a width of its own, so a long time does not push the icons apart */
${THEME} .comm-fx-tip .comm-fx-ms {
  display: flex;
  justify-content: center;
  width: 0;
  margin-top: 3px !important;
  padding: 0 !important;
  background: none !important;
  border: 0 !important;
  font-family: inherit !important;
  font-size: 12px !important;
  ${TEXT_OUTLINE}
}
${THEME} .comm-ctrl-badge > * { transform: skewX(20deg); }
${THEME} .comm-threat-spark,
${THEME} .ecu-chip-aggro {
  background: var(--cow-monster) !important;
  border: 0 !important;
  border-radius: 3px;
  color: #fff !important;
  transform: skewX(-20deg);
}
/* on the left end of the HP bar: in the corner it covered the name and its status badge */
${THEME} .comm-unit > .comm-threat-spark,
${THEME} .ecu-chip-vitals > .ecu-chip-aggro {
  top: auto !important;
  right: auto !important;
  min-width: 20px !important;
  padding: 0 4px !important;
  font-size: 12px !important;
}
${THEME} .comm-unit > .comm-threat-spark { bottom: 23px; left: 76px; height: 18px !important; }
${THEME} .comm-unit:has(> .comm-unit-vitals > .cow-unit-vitals:not(.has-face)) > .comm-threat-spark { left: 8px; }
${THEME} .comm-unit:has(> .comm-unit-vitals > .has-no-mp) > .comm-threat-spark { bottom: 5px; }
${THEME} .ecu-chip-vitals > .ecu-chip-aggro { bottom: 11px; left: 50px; height: 16px !important; }
${THEME} .ecu-chip-vitals:has(> .cow-unit-vitals:not(.has-face)) > .ecu-chip-aggro { left: 8px; }
`;

const METERS = `
${THEME} .ecu-meter-shell,
${THEME} .ecu-meter-cooltip,
${THEME} .ecu-meter-switch-overlay,
${THEME} .ecu-meter-bookmark-overlay,
${THEME} .ecu-meter-options-panel,
${THEME} .ecu-meter-tt {
  --meter-panel: var(--cow-panel);
  --meter-panel-solid: #15181d;
  --meter-border: transparent;
  --meter-title: #000;
  --meter-accent: var(--cow-accent);
  --meter-you: var(--cow-accent);
  --meter-cooltip-bg: var(--cow-panel);
  border-color: transparent;
  font-family: var(--ecu-theme-font), pixel, sans-serif;
}
/*
 * Laid out like the dialogs (Travel): one round panel with the black edge, a see-through head and
 * foot with dashed lines, the title white italic with its accent dash. The window takes the same
 * corners, so the outline of grouped meters follows them instead of leaving gaps.
 */
${THEME} .ecu-meter-shell {
  border: 0 !important;
  border-radius: var(--cow-corner);
  background: var(--cow-dots), var(--cow-panel);
  box-shadow: var(--cow-zine);
}
${THEME} .comm-pos-panel.ecu-meter-frame { border-radius: var(--cow-corner); }
${THEME} .ecu-meter-shell .ecu-meter-titlebar {
  background: transparent;
  border-bottom: 2px dashed rgb(255 255 255 / 0.16);
  box-shadow: none;
}
${THEME} .ecu-meter-titlebar .ecu-meter-ttl-text {
  padding-bottom: 3px;
  padding-right: 0.25em;
  background: linear-gradient(var(--cow-accent), var(--cow-accent)) left bottom / 22px 3px no-repeat;
  color: #fff;
  font-style: italic;
  text-shadow: 2px 2px 0 #000;
}
${THEME} .ecu-meter-cooltip,
${THEME} .ecu-meter-tt { background: var(--cow-panel); outline: 0; border-radius: var(--cow-corner-sm); }
/* Bars view: a fill starts flush with the row's edge and ends round */
${THEME} .ecu-meter-row .ecu-meter-fill {
  inset: 1px auto 1px 0;
  border-radius: 0 999px 999px 0;
}
${THEME} .ecu-meter-statusbar { background: transparent; border-top: 2px dashed rgb(255 255 255 / 0.16); }
${THEME} .ecu-meter-report-layout,
${THEME} .ecu-meter-shell.is-inspector .ecu-meter-inspector-body,
${THEME} .ecu-meter-shell.is-inspector .ecu-meter-player-tabs { background: #15181d; }
${THEME} .ecu-meter-player-tab.active,
${THEME} .ecu-meter-report-tab.active,
${THEME} .ecu-meter-plugin-rail-item.is-active {
  background: var(--cow-accent) !important;
  border-color: var(--cow-accent) !important;
  color: var(--cow-ink) !important;
}
${THEME} .ecu-meter-plugin-rail-item.is-active .ecu-meter-plugin-rail-ico { color: inherit; }
${THEME} .ecu-meter-opt-sec,
${THEME} .ecu-meter-plugin-rail-sec,
${THEME} .ecu-meter-plugin-rail-ico { color: var(--cow-accent); }
${THEME} .ecu-meter-opt-row input[type="checkbox"],
${THEME} .ecu-meter-shell .leg-item input[type="checkbox"] { border-color: var(--cow-accent); }
${THEME} .ecu-meter-opt-row input[type="checkbox"]:checked,
${THEME} .ecu-meter-shell .leg-item input[type="checkbox"]:checked { background: var(--cow-accent); }
${THEME} .ecu-meter-opt-row input[type="checkbox"]:checked::after,
${THEME} .ecu-meter-shell .leg-item input[type="checkbox"]:checked::after { border-color: var(--cow-ink); }
${THEME} .ecu-meter-opt-row input[type="range"] { accent-color: var(--cow-accent); }
`;

/**
 * Encounter Details: Time Line, Encounter and Deaths. A duration is a thin line in the HUD's colours
 * (buff lime like HP, cooldown violet like MP, debuff monster pink); tabs are slanted plates.
 */
const ENCOUNTER_DETAILS = `
${THEME} .ecu-meter-timeline {
  background: var(--cow-ink);
  color: #e8eef7;
  font-family: var(--ecu-theme-font), pixel, sans-serif;
}
${THEME} .ecu-meter-timeline-hd,
${THEME} .ecu-meter-enc-head { background: #000; border-bottom: 2px solid var(--cow-accent); }
${THEME} .ecu-meter-timeline-mark,
${THEME} .ecu-meter-enc-title { color: var(--cow-accent); ${TEXT_OUTLINE} }
${THEME} .ecu-meter-enc-title b { color: #fff; }
${THEME} .ecu-meter-timeline-meta,
${THEME} .ecu-meter-tl-legend { color: #9aa3ad; }
${THEME} .ecu-meter-tl-mode {
  border: 0;
  border-radius: 999px;
  padding-inline: 10px;
  background: #22262d;
  color: #c8d0dc;
}
${THEME} .ecu-meter-tl-mode:hover { background: #33373f; color: #fff; }
${THEME} .ecu-meter-tl-mode.is-active { background: var(--cow-accent); color: var(--cow-ink); }

${THEME} .ecu-meter-tl-gutter,
${THEME} .ecu-meter-tl-gutter-ruler,
${THEME} .ecu-meter-tl-ruler { background: #000; border-color: #22262d; }
${THEME} .ecu-meter-tl-gutter-axis-lab,
${THEME} .ecu-meter-tl-tick { color: #e8eef7; }
${THEME} .ecu-meter-tl-gutter-axis-lab.is-clock,
${THEME} .ecu-meter-tl-tick.is-wall { color: #7c8590; }
${THEME} .ecu-meter-tl-name-txt { ${TEXT_OUTLINE} }
${THEME} .ecu-meter-tl-now-btn { color: var(--cow-accent); }
${THEME} .ecu-meter-tl-now-btn:hover { background: var(--cow-accent); color: var(--cow-ink); }

${THEME} .ecu-meter-tl-gutter-lane,
${THEME} .ecu-meter-tl-lane { background: var(--cow-ink); border-bottom-color: #1c2026; }
${THEME} .ecu-meter-tl-gutter-lane.is-alt,
${THEME} .ecu-meter-tl-lane.is-alt { background: #15181d; }
${THEME} .ecu-meter-tl-gutter-lane:hover,
${THEME} .ecu-meter-tl-lane:hover { background: #22262d; box-shadow: none; }
${THEME} .ecu-meter-tl-gutter-lane.is-selected,
${THEME} .ecu-meter-tl-lane.is-selected {
  background: rgb(230 255 60 / 0.1);
  box-shadow: inset 3px 0 0 var(--cow-accent);
}
${THEME} .ecu-meter-tl-gridline { background: rgb(255 255 255 / 0.07); }
${THEME} .ecu-meter-tl-now {
  width: 3px;
  background: var(--cow-neon);
  box-shadow: 0 0 0 1px var(--cow-ink), 0 0 10px rgb(246 255 0 / 0.6);
}

/*
 * A duration is a dark capsule with a rim in its kind's colour, the icon at its start.
 * Borders and outlines only: a filter or shadow per icon
 * repaints every frame while the live track scrolls.
 */
${THEME} .ecu-meter-tl-block { --tl-cat: #a9a6ff; }
${THEME} .ecu-meter-tl-block.is-buff { --tl-cat: #b4f51a; }
${THEME} .ecu-meter-tl-block.is-debuff { --tl-cat: var(--cow-monster); }
${THEME} .ecu-meter-tl-block.is-gear { --tl-cat: #ff9d2e; }
${THEME} .ecu-meter-tl-block-bar,
${THEME} .ecu-meter-tl-block.is-sub .ecu-meter-tl-block-bar {
  left: 0;
  top: 0;
  bottom: 0;
  box-sizing: border-box;
  border: 2px solid var(--tl-cat);
  border-radius: 999px;
  background: color-mix(in srgb, var(--tl-cat) 22%, #15181d);
  box-shadow: none;
  opacity: 1;
}
${THEME} .ecu-meter-tl-block:hover .ecu-meter-tl-block-bar {
  filter: none;
  background: color-mix(in srgb, var(--tl-cat) 40%, #15181d);
}
/*
 * The icon keeps its whole square art (a circle cropped it too tightly), with a ring in its kind's
 * colour. The ring is an outline: a border would shrink the box and push the sprite off centre.
 */
${THEME} .ecu-meter-tl-block-ico {
  margin-left: 2px;
  border-radius: 3px;
  outline: 2px solid var(--tl-cat);
  outline-offset: 0;
  background: #000;
}
${THEME} .ecu-meter-tl-block-ico:hover { filter: none; outline-color: #fff; }
${THEME} .ecu-meter-tl-death {
  background: var(--cow-monster);
  border-color: #000;
  box-shadow: 0 0 6px rgb(255 79 109 / 0.7);
}
${THEME} .ecu-meter-tl-legend-swatch { border-radius: 999px; }
${THEME} .ecu-meter-tl-legend-item.is-cd .ecu-meter-tl-legend-swatch { background: #a9a6ff; }
${THEME} .ecu-meter-tl-legend-item.is-buff .ecu-meter-tl-legend-swatch { background: #b4f51a; }
${THEME} .ecu-meter-tl-legend-item.is-debuff .ecu-meter-tl-legend-swatch,
${THEME} .ecu-meter-tl-legend-item.is-death .ecu-meter-tl-legend-swatch { background: var(--cow-monster); }
${THEME} .ecu-meter-tl-legend-item.is-gear .ecu-meter-tl-legend-swatch { background: var(--cow-xp-fill); }

/* tooltips: the same colours as the bars */
${THEME} .ecu-meter-tt-tl-cat { color: var(--cow-accent); }
${THEME} .ecu-meter-tt-ev-pill { border-radius: 999px; color: var(--cow-ink); }
${THEME} .ecu-meter-tt-ev-pill.is-cd { background: #a9a6ff; }
${THEME} .ecu-meter-tt-ev-pill.is-buff { background: #b4f51a; }
${THEME} .ecu-meter-tt-ev-pill.is-debuff,
${THEME} .ecu-meter-tt-ev-pill.is-death { background: var(--cow-monster); }
${THEME} .ecu-meter-tt-ev-pill.is-gear { background: #ff9d2e; }

/* Encounter and Deaths tabs */
${THEME} .ecu-meter-encounter,
${THEME} .ecu-meter-death { background: var(--cow-ink); }
${THEME} .ecu-meter-enc-grid { background: #000; }
${THEME} .ecu-meter-enc-widget { background: #15181d; }
${THEME} .ecu-meter-enc-widget-hd {
  background: #000;
  border-bottom: 0;
  font-family: var(--ecu-theme-font), pixel, sans-serif;
  ${TEXT_OUTLINE}
}
${THEME} .ecu-meter-enc-deathname,
${THEME} .ecu-meter-death-victim { color: var(--cow-monster); }
${THEME} .ecu-meter-death-side button.active {
  background: var(--cow-accent);
  color: var(--cow-ink);
  box-shadow: none;
}
${THEME} .ecu-meter-death-side button.active .ecu-meter-death-side-num,
${THEME} .ecu-meter-death-side button.active .ecu-meter-death-side-time { color: inherit; }
`;

const ABILITY_TIMELINE = `
${THEME} .ecu-abil-panel {
  --ecu-abil-gold: var(--cow-accent);
  --ecu-abil-accent: var(--cow-accent);
}
${THEME} .ecu-abil-panel .ecu-abil-section-name { color: var(--cow-accent); }
${THEME} .ecu-abil-icon { background: #000; border-color: #000; }
${THEME} .ecu-abil-icon--imminent {
  border-color: var(--cow-accent);
  box-shadow: 0 0 10px rgb(230 255 60 / 0.55);
}
`;

/** Farm, instance run, threat */
const SMALL_PANELS = `
${THEME} .ecu-farm.is-details { background: var(--cow-panel); border-color: transparent; }
/* the wider font cut the kill counts off */
${THEME} .ecu-farm.is-details { max-width: min(300px, 92vw); }
${THEME} .ecu-farm__portrait,
${THEME} .ecu-farm__chip-drop.ecu-item-instance-host,
${THEME} .ecu-farm__kpi-row,
${THEME} .ecu-farm__signal,
${THEME} .ecu-farm__chart,
${THEME} .ecu-farm__btn,
${THEME} .ecu-farm__tab { background: #000; border-color: transparent; }
${THEME} .ecu-farm__empty { background: var(--cow-panel); border-color: transparent; }
${THEME} .ecu-farm__btn.is-on,
${THEME} .ecu-farm__tab.is-on { background: var(--cow-accent); color: var(--cow-ink); }
${THEME} .ecu-farm__open:hover,
${THEME} .ecu-farm__more:hover,
${THEME} .ecu-farm__signal b { color: var(--cow-accent); }

${THEME} .ecu-inst-run__fill { background: var(--cow-accent); }
${THEME} .comm-threat-row.is-you { background: rgb(230 255 60 / 0.1) !important; }
${THEME} .comm-threat-table select { background: #000 !important; border-color: transparent !important; }
`;

/** A round map with its name on a slanted tag above it, in a window of any shape */
const MINIMAP = `
${THEME} .comm-minimap {
  align-items: center;
  background: none;
  box-shadow: none;
  overflow: visible;
  container-type: size;
}
/* the largest circle that fits under the tag, with room for its rim */
${THEME} .comm-minimap-stage {
  flex: none;
  width: min(100cqw - 12px, 100cqh - 38px);
  height: min(100cqw - 12px, 100cqh - 38px);
  margin-top: 7px;
  overflow: hidden;
  background: var(--cow-panel);
  border-radius: 50%;
  box-shadow: 0 0 0 3px #000, 0 0 0 5px var(--cow-accent);
}
${THEME} .comm-minimap[data-bg="faint"] .comm-minimap-stage { background: rgb(21 24 29 / 0.35); }
${THEME} .comm-minimap[data-bg="transparent"] .comm-minimap-stage { background: none; }

${THEME} .comm-minimap-titlebar {
  position: relative;
  /* over the map, where its tools open */
  z-index: 1;
  max-width: 100%;
  padding: 2px 14px;
  border: 0;
}
${THEME} .comm-minimap-titlebar::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: #000;
  border-radius: 999px;
}
${THEME} .comm-minimap-title { color: #fff; }
/* out of the tag, or the hidden buttons would squeeze the name */
${THEME} .comm-minimap-tools {
  position: absolute;
  top: calc(100% + 26px);
  left: 50%;
  transform: translateX(-50%);
}
${THEME} .comm-minimap-tools button { background: #23262c; border-color: transparent; border-radius: 999px; }
${THEME} .comm-minimap-tools button:hover { background: #33363d; }
${THEME} .comm-minimap .comm-minimap-legend {
  right: auto;
  bottom: 16%;
  left: 50%;
  justify-content: center;
  width: max-content;
  max-width: 70%;
  background: var(--cow-panel);
  border-color: transparent;
  border-radius: 999px;
  transform: translateX(-50%);
}
`;

const CHIPS = [
  '.ecu-server-info > *',
  '.ecu-map-info',
  '.ecu-farm__kills',
  '.ecu-farm__gold-band',
  '.ecu-farm__chip',
  '.ecu-farm__empty',
];
const chips = (state: string) => CHIPS.map((chip) => `${THEME} ${chip}${state}`).join(',\n');

/** Info chips are capsules with the zine edge, like the action tray */
const SLANTED_CHIPS = `
${chips('')} {
  padding: 4px 14px !important;
  background: var(--cow-ink) !important;
  border-width: 0 !important;
  border-radius: 999px !important;
  box-shadow: var(--cow-ring);
}
${THEME} .ecu-farm__gold-band { padding: 0 10px !important; }
/* a live event keeps its colour as the capsule's ring */
${THEME} .ecu-server-info > * { border-width: 2px !important; border-style: solid !important; }
${THEME} button.ecu-farm__chip:hover,
${THEME} .ecu-farm__kills:hover,
${THEME} .ecu-server-info > button:hover { background: #33363d !important; }
`;

/** The client's own badges on item slots: it sizes them for its thin pixel font */
const ITEM_BADGES = `
${THEME} #comm-ui :is(.iqui, .iuui, .truui, .trruui):not(.is-compact) {
  height: 14px;
  padding: 0 3px;
  border: 0;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.8);
  font-size: 12px;
}
${THEME} #comm-ui :is(.iqui, .iuui, .truui, .trruui):not(.is-compact, .ivu) { line-height: 14px; }
${THEME} #comm-ui .iqui:not(.is-compact) { right: 0; bottom: 0; }
${THEME} #comm-ui .iuui { left: 0; bottom: 0; }
${THEME} #comm-ui .truui { left: 0; top: 0; }
${THEME} #comm-ui .trruui { right: 0; top: 0; }
/* most of a bag can be locked: a corner says it without hiding the item */
${THEME} #comm-ui .truui.ixu {
  width: 10px;
  height: 10px;
  padding: 0;
  border-radius: 0;
  background: currentColor;
  font-size: 0;
  clip-path: polygon(0 0, 100% 0, 0 100%);
}
`;

const BAG = `
/* Upgrade, Craft, Sort and Refresh as round icons; the title says which, the count is a badge */
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action] {
  position: relative;
  width: 30px;
  min-width: 30px;
  height: 30px;
  padding: 0 !important;
  font-size: 0 !important;
  border-radius: 999px;
}
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action]::before {
  content: "";
  position: absolute;
  inset: 7px;
  background: currentColor;
  -webkit-mask: var(--icon) center / contain no-repeat;
  mask: var(--icon) center / contain no-repeat;
}
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action]:disabled { opacity: 0.45; }
${THEME} .comm-bag-sync-chrome button[data-count]:not([data-count="0"])::after {
  content: attr(data-count);
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  box-sizing: border-box;
  background: var(--cow-accent);
  border-radius: 999px;
  color: var(--cow-ink);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action="upgrade"] { --icon: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'><path d='M12 2l8 9h-5v10H9V11H4z'/></svg>"); }
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action="craft"] { --icon: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'><path d='M13 3l8 8-3.5 3.5-8-8z'/><path d='M11.5 9.5 2.5 18.5l3 3 9-9z'/></svg>"); }
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action="sort"] { --icon: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'><path d='M3 4h18v3.5H3zM3 10.25h12v3.5H3zM3 16.5h6V20H3z'/></svg>"); }
${THEME} .comm-bag-sync-chrome button[data-ecu-bag-action="refresh"] { --icon: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 12a8 8 0 1 1-2.6-5.9'/><path d='M20 3v5h-5'/></svg>"); }
${THEME} .comm-bag-panel__head { padding: 4px 8px; }
${THEME} .comm-bag-panel__title { color: #fff; }
/* the panel has its own title */
${THEME} .comm-pos-bag .comm-pos-arrange-label { visibility: hidden; }
${THEME} .comm-bag-sync-chrome {
  margin-bottom: 0 !important;
  background: transparent !important;
  border-color: transparent !important;
}
${THEME} .comm-bag-sync-chrome > button,
${THEME} .comm-bag-sync-chrome > div > button {
  background: #23262c !important;
  border-color: transparent !important;
  border-radius: 999px;
  color: #fff !important;
}
${THEME} .comm-bag-sync-chrome > button:hover:enabled,
${THEME} .comm-bag-sync-chrome > div > button:hover:enabled {
  background: var(--cow-accent) !important;
  color: var(--cow-ink) !important;
}
${THEME} .comm-bag-sync-chrome button:disabled { opacity: 0.5; }
${THEME} .comm-bag-mount .theinventory {
  background: transparent !important;
  border: 0 !important;
  font-size: 15px !important;
}
${THEME} .comm-bag-mount .theinventory > div[style*="border-bottom: 5px"] {
  margin: 0 2px 4px !important;
  border-bottom: 1px solid #33363d !important;
}
/* plain slots step back; a coloured frame still means something */
${THEME} .comm-bag-mount .theinventory div[style*="solid gray"] { border-color: #33363d !important; }
`;

export const HUD_STYLES = [
  UNIT_FRAMES,
  EFFECTS,
  METERS,
  ENCOUNTER_DETAILS,
  ABILITY_TIMELINE,
  SMALL_PANELS,
  MINIMAP,
  SLANTED_CHIPS,
  ITEM_BADGES,
  BAG,
].join('\n');
