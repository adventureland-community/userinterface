import { SLANT } from '../../const/styles';

export const UNIT_VITALS_STYLES = `
/* a size is these numbers, the rest follows */
.cow-unit-vitals {
  --hp-height: 20px;
  --mp-height: 15px;
  --bar-gap: 3px;
  --plate-padding: 4px;
  --face-width: 48px;
  --frame-color: transparent;
  --face-height: calc(var(--hp-height) + var(--bar-gap) + var(--mp-height));
  --plate-height: calc(var(--face-height) + 2 * var(--plate-padding));
  /* tan(20deg): how far the plate's foot reaches to the left */
  --lean: calc(var(--plate-height) * 0.364);
  width: 100%;
  min-width: 0;
  pointer-events: none;
}
.cow-unit-vitals.is-compact {
  --hp-height: 14px;
  --mp-height: 7px;
  --bar-gap: 2px;
  --plate-padding: 3px;
  --face-width: 34px;
}
.cow-unit-vitals.is-boss {
  --hp-height: 24px;
  --face-width: 58px;
  /* bosses stack, and stick out over their plate */
  padding-top: 14px;
}
.cow-unit-vitals.has-no-mp { --mp-height: 0px; --bar-gap: 0px; }
.cow-unit-vitals.is-watched { --frame-color: var(--cow-neon); }

.cow-unit-vitals.has-face .cow-name-row { padding-left: calc(var(--lean) + var(--face-width) + 6px); }
.cow-unit-vitals__plate {
  display: flex;
  gap: 5px;
  height: var(--plate-height);
  margin-left: var(--lean);
  padding: var(--plate-padding);
  box-sizing: border-box;
  background: #000;
  border-radius: 6px;
  /* aggro, fear, selected or watched */
  box-shadow: 0 0 0 2px var(--frame-color);
  transform: skewX(-${SLANT});
  transform-origin: 0 0;
  /* or the portrait's slanted box would count as content to scroll to */
  contain: layout;
}
.cow-unit-vitals__bars {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--bar-gap);
  min-width: 0;
}
.cow-unit-vitals__hp { position: relative; }
.cow-unit-vitals .cow-plate-bar { height: var(--hp-height); font-size: 13px; }
.cow-unit-vitals .cow-plate-bar.is-mp { height: var(--mp-height); font-size: 12px; }

/* player and target frames: HP%, TTK and range get their own line, so they never cut the name */
.comm-unit:not(.has-fx-inbar) .cow-name-row .comm-boss-pct {
  position: absolute;
  right: 0;
  bottom: 100%;
  font-size: 13px !important;
}
/* room for that line inside the frame, or the window's title strip opens over it */
.comm-unit:not(.has-fx-inbar):has(.comm-boss-pct) .cow-unit-vitals { padding-top: 17px; }
/* too narrow for a word; the icon has a tooltip */
.cow-name-row.is-compact .comm-ctrl-badge > span { display: none; }
`;
