const THEME = 'html[data-ecu-theme="cow-retro"]';

// Panels and dialogs come with their own colours, so they are listed here by what each part is.
// To theme a new one, add its classes to the lists.

const scoped = (selectors: string[], state = '') =>
  selectors.map((selector) => `${THEME} ${selector}${state}`).join(',\n');

const DIALOGS = [
  '.ecu-cwb',
  '.ecu-crb',
  '.ecu-dmb',
  '.ecu-upg',
  '.ecu-pg',
  '.ecu-trv',
  '.ecu-bbw',
  '.ecu-bag-split',
  '.ecu-trade-prompt',
  '.ecu-comm-wiz',
  '.ecu-comm-notice-card',
  '.comm-wishlist-picker',
  '.comm-mail__caps-modal',
  '.CommandPanel',
];

/** Menus, popovers and toasts: short text, all in the theme's font */
const POPUPS = [
  '.comm-bag-ctx',
  '.comm-bag-shrine-popover',
  '.comm-pos-wc-menu',
  '.ecu-comm-hover',
  '.ecu-qsearch-menu',
  '.ecu-mail-toast',
  '.ecu-batch-toast',
  '.comm-mail__search-opts',
  '.comm-mail__suggest',
  '.MarketPanel-giveawayPop',
];

const HEADS = [
  '.ecu-cwb__head',
  '.ecu-trv__head',
  '.ecu-comm-wiz-chrome',
  '.ecu-comm-wiz-cl-head',
  '.MarketPanel-head',
  '.BankPanel-head',
];

const TITLES = [
  '.ecu-cwb__title',
  '.ecu-crb__title',
  '.ecu-crb__secLbl',
  '.ecu-dmb__title',
  '.ecu-dmb__outputs-lbl',
  '.ecu-upg__title',
  '.ecu-upg__section-label',
  '.ecu-pg__title',
  '.ecu-trv__title',
  '.ecu-trv__secLabel',
  '.ecu-bbw__title',
  '.ecu-bag-split__title',
  '.ecu-trade-prompt__title',
  '.ecu-comm-notice-title',
  '.ecu-comm-wiz-cl-section-label',
  '.comm-wishlist-picker__title',
  '.comm-mail__title',
  '.comm-mail__caps-modal-title',
  '.MarketPanel-title',
  '.BankPanel-sectionTitle',
  '.CommandPanel-title',
  '.CommandPanel-side__title',
  '.ecu-chat-title-label',
];

const PLAIN_BUTTONS = [
  '.ecu-cwb__btn',
  '.ecu-cwb__pillBtn',
  '.ecu-crb__btn',
  '.ecu-crb__chip',
  '.ecu-dmb__btn',
  '.ecu-dmb__chip',
  '.ecu-upg__btn',
  '.ecu-pg__btn',
  '.ecu-pg__copy',
  '.ecu-trv__tab',
  '.ecu-bbw__btn',
  '.ecu-bbw__chip',
  '.ecu-bag-split__presets button',
  '.ecu-bag-split__actions button',
  '.ecu-trade-prompt__chips button',
  '.ecu-trade-prompt__actions button',
  '.ecu-comm-wiz-btn',
  '.ecu-comm-wiz-cl-close',
  '.comm-wishlist-picker__foot button',
  '.comm-mail__btn',
  '.comm-mail__back',
  '.comm-mail__pill',
  '.comm-mail__items-seg-btn',
  '.comm-mail__caps-filter',
  '.MarketPanel-seg button',
  '.MarketPanel-filtersBtn',
  '.MarketPanel-rowMore',
  '.BankPanel-btn',
  '.BankPanel-expand',
  '.BankPanel-seg button',
  '.BankPanel-readySub button',
  '.CommandPanel-tab',
  '.ecu-chat-sidebar-btn',
  '.ecu-chat-filter-btn',
  '.ecu-chat-expand',
  '.ecu-chat-title-toggle',
  '.ecu-chat-load-older',
  '.ecu-panel-expand',
];

/** Their text colour says buy, sell, danger and so on */
const TINTED_BUTTONS = [
  '.ecu-trv__btn',
  '.MarketPanel-btn',
  '.MarketPanel-rowAct',
  '.CommandPanel-toolbar button',
];

/** The main action, or the chosen one of several */
const CHOSEN_BUTTONS = [
  '.ecu-cwb__btn.is-primary',
  '.ecu-cwb__pillBtn.is-on',
  '.ecu-crb__btn.is-primary',
  '.ecu-dmb__btn.is-primary',
  '.ecu-upg__btn.is-primary',
  '.ecu-pg__btn.is-primary',
  '.ecu-trv__tab.is-on',
  '.ecu-bbw__btn.is-primary',
  '.ecu-bag-split__presets button.is-active',
  '.ecu-bag-split__actions button.primary',
  '.ecu-trade-prompt__chips .ecu-trade-prompt__chip.is-active',
  '.ecu-trade-prompt__actions button.primary',
  '.ecu-comm-wiz-btn.primary',
  '.comm-mail__btn--gold',
  '.comm-mail__pill.is-on',
  '.comm-mail__items-seg-btn.is-on',
  '.comm-mail__caps-filter.is-on',
  '.MarketPanel-seg button.is-on',
  '.MarketPanel-filtersBtn.is-active',
  '.BankPanel-seg button.is-on',
  '.BankPanel-readySub button.is-on',
  '.CommandPanel-tab.is-active',
  '.ecu-chat-filter-btn.is-active',
  '.ecu-chat-send',
];

const INPUTS = [
  '.ecu-cwb__search',
  '.ecu-cwb__qtyInput',
  '.ecu-crb__input',
  '.ecu-dmb__input',
  '.ecu-trv__search',
  '.ecu-bbw__qtyInput',
  '.ecu-trade-prompt__field input[type="text"]',
  '.ecu-trade-prompt__select',
  '.ecu-qsearch-field',
  '.ecu-chat-input',
  '.ecu-settings-search',
  '.ecu-settings-row select',
  '.ecu-settings-row input[type="text"]',
  '.ecu-settings-row input[type="number"]',
  '.comm-wishlist-picker__search',
  '.comm-mail__search-shell',
  '.comm-mail__opts-input',
  '.comm-mail__compose textarea',
  '.MarketPanel-sort select',
];

/** Boxes inside a panel; their borders stay, many tell a state */
const WELLS = [
  '.ecu-cwb__toolbar',
  '.ecu-cwb__tableHead',
  '.ecu-cwb__detail',
  '.ecu-cwb__right',
  '.ecu-cwb__qRow',
  '.ecu-crb__detail',
  '.ecu-crb__ing',
  '.ecu-dmb__outputs',
  '.ecu-upg__trial',
  '.ecu-upg__trial-result',
  '.ecu-upg__stat',
  '.ecu-upg__mini',
  '.ecu-upg__tiles',
  '.ecu-upg__skills-row',
  '.ecu-pg__codeRow',
  '.ecu-trv__topBar',
  '.ecu-trv__tabs',
  '.ecu-bag-split__stack',
  '.ecu-trade-prompt__nearby',
  '.ecu-comm-wiz-cap',
  '.ecu-comm-wiz-cl-nav',
  '.ecu-comm-wiz-cl-body',
  '.ecu-comm-wiz-cl-foot',
  '.comm-mail__card',
  '.comm-mail__attach',
  '.comm-mail__items-seg',
  '.comm-mail__items-cell',
  '.MarketPanel-tools',
  '.MarketPanel-you',
  '.MarketPanel-youStand',
  '.MarketPanel-youActs',
  '.MarketPanel-ph',
  '.MarketPanel-focusTop',
  '.MarketPanel-focusGives',
  '.MarketPanel-focusTrades',
  '.MarketPanel-focusColH',
  '.BankPanel-changes',
  '.BankPanel-changeTile',
  '.BankPanel-packGrid',
  '.BankPanel-slot',
  '.BankPanel-cell',
  '.BankPanel-recipeCard',
  '.CommandPanel-tabs',
];

/** Boxes to click on */
const CARDS = [
  '.ecu-crb__recipe',
  '.ecu-upg__tile',
  '.ecu-bbw__bagItem',
  '.comm-wishlist-picker__item',
  '.MarketPanel-itemCard',
  '.MarketPanel-tradeStackRow',
];

const CHOSEN_CARDS = [
  '.ecu-cwb__row.is-selected',
  '.ecu-crb__recipe.is-selected',
  '.ecu-upg__tile.is-on',
  '.ecu-bbw__bagItem.is-selected',
  '.ecu-comm-wiz-cl-nav-btn.is-active',
  '.comm-mail__items-cell.is-sel',
  '.MarketPanel-itemCard.is-on',
  '.CommandPanel-snip.is-on',
  '.ecu-chat-conv.is-active',
  '.ecu-server-dd-option.is-active',
];

const PROGRESS_FILLS = [
  '.ecu-upg__progress-fill',
  '.ecu-batch-toast > div:last-child > div',
  '.comm-bag-sort-progress > div:last-child > div',
];

const ROLES = `
${scoped([...DIALOGS, ...POPUPS])} {
  background: #15181d !important;
  border-color: transparent !important;
  border-radius: 0 !important;
  outline-color: transparent;
}
${scoped(HEADS)} {
  background: #000 !important;
  border-bottom: 2px solid var(--cow-accent) !important;
}

/* a heavy font is for headings and buttons; what is read in lines keeps the panel's own */
${scoped([...TITLES, ...PLAIN_BUTTONS, ...TINTED_BUTTONS, ...POPUPS])},
${scoped(['.comm-bag-ctx button', '.ecu-item-badge', '.ecu-disconnect-overlay-card'])} {
  font-family: var(--ecu-theme-font), pixel, sans-serif !important;
  font-weight: var(--ecu-theme-font-weight) !important;
}
${scoped(TITLES)} { color: var(--cow-accent) !important; text-shadow: none; }

${scoped([...PLAIN_BUTTONS, ...TINTED_BUTTONS])} {
  background: #23262c !important;
  border-color: transparent !important;
  border-radius: 3px;
}
${scoped(PLAIN_BUTTONS)} { color: #fff !important; }
${scoped([...PLAIN_BUTTONS, ...TINTED_BUTTONS], ':where(:hover:not(:disabled))')} { background: #33363d !important; }
${scoped(CHOSEN_BUTTONS)} {
  background: var(--cow-accent) !important;
  border-color: var(--cow-accent) !important;
  color: var(--cow-ink) !important;
}

${scoped(INPUTS)} { background: #000 !important; border-color: #33363d !important; border-radius: 0; }
${scoped(INPUTS, ':where(:focus, :focus-within)')} { border-color: var(--cow-accent) !important; }

${scoped([...WELLS, ...CARDS])} { background: rgb(0 0 0 / 0.35) !important; }
${scoped(CARDS, ':where(:hover)')} { background: #23262c !important; }
${scoped(CHOSEN_CARDS)} {
  background: rgb(230 255 60 / 0.14) !important;
  border-color: var(--cow-accent) !important;
}
${scoped(PROGRESS_FILLS)} { background: var(--cow-accent) !important; }

${scoped(['.comm-bag-ctx button', '.comm-bag-ctx__item', '.comm-pos-wc-item'])} { color: #fff; }
${scoped(
  ['.comm-bag-ctx button', '.comm-bag-ctx__item', '#comm-ui .comm-pos-wc-item'],
  ':hover:not(:disabled, .is-disabled)',
)} { background: var(--cow-accent); color: var(--cow-ink); }
${THEME} .ecu-upg__trial { border-left-color: var(--cow-accent); }
${THEME} .ecu-upg__tile-badge:not(.is-buy) { background: var(--cow-accent); color: var(--cow-ink); }
${THEME} .ecu-item-badge { border-width: 0; border-radius: 2px; background: rgb(0 0 0 / 0.8); }
`;

/** The strip over a window: its name, lock, menu and close */
const WINDOW_BARS = `
${THEME} #comm-ui .comm-pos-edit-grip,
${THEME} #comm-ui .comm-pos-arrange-overlay .comm-pos-arrange-title,
${THEME} #comm-ui .comm-pos-panel:not(.comm-pos-hidden) .comm-pos-edit-header {
  background: #000 !important;
  border-color: #000 !important;
  color: #fff !important;
}
${THEME} #comm-ui .comm-pos-window-chrome button:not(.comm-pos-wc-item),
${THEME} #comm-ui .comm-pos-panel-close {
  background: #000 !important;
  border-color: #000 !important;
  color: #fff !important;
}
${THEME} #comm-ui .comm-pos-window-chrome button:not(.comm-pos-wc-item):hover,
${THEME} #comm-ui .comm-pos-panel-close:hover { color: var(--cow-accent) !important; }
/* one height for all of them, whatever the font's own line is; fingers get the larger defaults */
@media (hover: hover) and (pointer: fine) {
  ${THEME} #comm-ui .comm-pos-arrange-overlay,
  ${THEME} #comm-ui .comm-pos-edit-grip-row { align-items: flex-start !important; }
  /* a button inside a plain box sits on its text line, a little lower than its neighbours */
  ${THEME} #comm-ui .comm-pos-arrange-overlay .comm-pos-window-chrome > * { display: flex; }
  ${THEME} #comm-ui .comm-pos-arrange-overlay > .comm-pos-edit-grip,
  ${THEME} #comm-ui .comm-pos-arrange-overlay > .comm-pos-arrange-title {
    height: 24px;
    padding: 0 8px !important;
    box-sizing: border-box;
    font-size: 14px !important;
    line-height: 1 !important;
  }
  ${THEME} #comm-ui .comm-pos-arrange-overlay .comm-pos-window-chrome button:not(.comm-pos-wc-item),
  ${THEME} #comm-ui .comm-pos-arrange-overlay .comm-pos-panel-close-in-chrome {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px !important;
    height: 24px !important;
    padding: 0 !important;
    box-sizing: border-box;
    font-size: 13px !important;
    line-height: 1 !important;
  }
}
`;

const PAPERDOLL = `
/* the window hugs what is in it; a saved size cut through the gear */
${THEME} #comm-ui .comm-pos-paperdoll {
  width: fit-content !important;
  height: fit-content !important;
  max-width: 100vw !important;
}
${THEME} #comm-ui .comm-pos-paperdoll > .comm-pos-resize { display: none; }
${THEME} .comm-paperdoll {
  width: 368px !important;
  max-width: 100vw !important;
  background:
    repeating-linear-gradient(115deg, rgb(255 255 255 / 0.035) 0 6px, transparent 6px 14px),
    var(--cow-panel) !important;
  /* keeps the class's colour, or the warning of old data */
  border-width: 0 0 0 4px !important;
}
${THEME} .comm-paperdoll-hd {
  padding: 8px 8px 4px 4px !important;
  background: none !important;
  border: 0 !important;
}
${THEME} .comm-paperdoll-dot { display: none; }
${THEME} .comm-paperdoll-hd .cow-name-row { padding-bottom: 0; }
${THEME} .cow-paperdoll-name { overflow: hidden; text-overflow: ellipsis; }
/* one dark pill, its parts split by slanted lines */
${THEME} .comm-paperdoll-meta {
  gap: 2px 0 !important;
  align-self: flex-start;
  padding: 3px 14px;
  background: var(--cow-ink);
  border-radius: 12px;
  white-space: nowrap;
}
${THEME} .comm-paperdoll-meta > span + span::before {
  content: "";
  display: inline-block;
  width: 2px;
  height: 12px;
  margin: 0 10px;
  vertical-align: -2px;
  background: #3a3d45;
  transform: skewX(-20deg);
}
/* Zenless Zone Zero's character sheet: dark rows, white bold names and values */
${THEME} .comm-paperdoll-stats {
  gap: 4px 8px !important;
  padding: 0 !important;
  background: none !important;
  border: 0 !important;
}
${THEME} .comm-stat {
  align-items: center;
  padding: 3px 10px;
  white-space: nowrap;
  background: var(--cow-ink);
  border-radius: 4px;
}
${THEME} .comm-stat > span:first-child { color: var(--stat-accent, #fff) !important; }
/* differences to the watched one: the same rows, lower */
${THEME} .comm-paperdoll-vs { padding-top: 0 !important; border: 0 !important; }
${THEME} .comm-paperdoll-vs-grid {
  gap: 2px 8px !important;
  margin-top: 4px;
  padding: 0 !important;
  background: none !important;
  border: 0 !important;
}
${THEME} .comm-paperdoll-vs-grid > div {
  padding: 1px 10px;
  background: var(--cow-ink);
  border-radius: 4px;
}
${THEME} .comm-paperdoll-vs-grid > div > span:first-child { color: #c9ccd2 !important; }
${THEME} .comm-paperdoll-gear { border: 0 !important; padding-top: 0 !important; }
${THEME} .comm-paperdoll-gear-title { padding-left: 4px; color: var(--cow-accent) !important; }
${THEME} .comm-paperdoll-gear-row { display: flex; gap: 8px; }
`;

export const PANEL_STYLES = [ROLES, WINDOW_BARS, PAPERDOLL].join('\n');
