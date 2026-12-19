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
${THEME} .comm-fx-icon:not(.is-dense) > div:first-child > div {
  background-color: #000 !important;
  border-color: #000 !important;
  border-radius: 3px;
}
${THEME} .comm-fx-icon.is-debuff:not(.is-dense) > div:first-child > div {
  border-color: var(--cow-monster) !important;
}
${THEME} .comm-fx-icon [class*="skidloader"] { background-color: var(--cow-accent) !important; }
${THEME} .comm-fx-ms,
${THEME} .comm-fx-overflow {
  background: #000 !important;
  border-color: transparent !important;
  border-radius: 3px;
}
${THEME} .comm-fx-overflow { color: var(--cow-accent) !important; }
/* the stripe keeps the colour that tells how bad it is */
${THEME} .comm-ctrl-badge {
  background: #000 !important;
  border-width: 0 0 0 4px !important;
  border-radius: 3px;
  transform: skewX(-20deg);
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
${THEME} .comm-unit:has(> .comm-unit-vitals > .has-no-mp) > .comm-threat-spark { bottom: 5px; }
${THEME} .ecu-chip-vitals > .ecu-chip-aggro { bottom: 11px; left: 50px; height: 16px !important; }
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
${THEME} .ecu-meter-cooltip,
${THEME} .ecu-meter-tt { background: var(--cow-panel); outline: 0; border-radius: 0; }
/* bars lean like every other bar */
${THEME} .ecu-meter-row .ecu-meter-fill {
  border-radius: 0;
  clip-path: polygon(0 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
}
${THEME} .ecu-meter-statusbar { background: #000; border-top: 0; }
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
  border-radius: 6px;
  transform: skewX(-20deg);
}
${THEME} .comm-minimap-title { color: #fff; }
/* out of the tag, or the hidden buttons would squeeze the name */
${THEME} .comm-minimap-tools {
  position: absolute;
  top: calc(100% + 26px);
  left: 50%;
  transform: translateX(-50%);
}
${THEME} .comm-minimap-tools button { background: #23262c; border-color: transparent; border-radius: 3px; }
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
  border-radius: 6px;
  transform: translateX(-50%);
}
`;

const CHIPS = [
  '.ecu-server-info > *',
  '.ecu-map-info',
  '.ecu-farm__gold-band',
  '.ecu-farm__chip',
  '.ecu-farm__empty',
];
const chips = (state: string) => CHIPS.map((chip) => `${THEME} ${chip}${state}`).join(',\n');

/** Only the plate behind a chip leans, its text stays upright */
const SLANTED_CHIPS = `
${chips('')} {
  position: relative;
  isolation: isolate;
  padding: 4px 14px !important;
  background: none !important;
  border-width: 0 !important;
}
${THEME} .ecu-farm__gold-band { padding: 0 10px !important; }
${chips('::before')} {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--cow-panel);
  border-radius: 8px;
  transform: skewX(-20deg);
}
/* a live event keeps its colour as a stripe */
${THEME} .ecu-server-info > *::before { border-left: 4px solid; border-left-color: inherit; }
${THEME} button.ecu-farm__chip:hover::before,
${THEME} .ecu-server-info > button:hover::before { background: #33363d; }
`;

/** The client's own badges on item slots: it sizes them for its thin pixel font */
const ITEM_BADGES = `
${THEME} #comm-ui :is(.iqui, .iuui, .truui, .trruui):not(.is-compact) {
  height: 14px;
  padding: 0 3px;
  border: 0;
  border-radius: 2px;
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
${THEME} .comm-bag-panel__head { padding: 4px 8px; background: #000; border-bottom: 2px solid var(--cow-accent); }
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
  border-radius: 3px;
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
  ABILITY_TIMELINE,
  SMALL_PANELS,
  MINIMAP,
  SLANTED_CHIPS,
  ITEM_BADGES,
  BAG,
].join('\n');
