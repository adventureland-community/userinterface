import { SLANT, TEXT_OUTLINE } from '../../const/styles';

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
  --hp-height: 22px;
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
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--bar-gap);
  min-width: 0;
}
/* only as tall as HP is above MP, so threshold marks stay off the MP bar */
.cow-unit-vitals__hp { position: relative; height: var(--hp-height); }
.cow-unit-vitals .cow-plate-bar { height: var(--hp-height); font-size: 13px; }
.cow-unit-vitals .cow-plate-bar.is-mp { height: var(--mp-height); font-size: 12px; }
/* MP over HP's corner, set off by a black ring, as for the watched character in the strip */
.cow-unit-vitals:not(.is-compact, .has-no-mp) .cow-unit-vitals__hp .cow-plate-bar { height: var(--face-height); }
.cow-unit-vitals:not(.is-compact) .cow-unit-vitals__hp .cow-plate-bar__label { bottom: auto; height: var(--hp-height); }
.cow-unit-vitals:not(.is-compact) .cow-plate-bar.is-mp {
  position: absolute;
  inset: auto 0 0 52%;
  box-shadow: 0 0 0 var(--bar-gap) #000;
}

/* player and target frames: HP%, TTK and range get their own line, so they never cut the name */
.comm-unit.has-fx-overlay .cow-name-row .comm-boss-pct {
  position: absolute;
  right: 0;
  bottom: 100%;
  font-size: 13px !important;
}
/* room for that line inside the frame, or the window's title strip opens over it */
.comm-unit.has-fx-overlay:has(.comm-boss-pct) .cow-unit-vitals { padding-top: 17px; }
/* a boss's effects, and on the right its target: on a line of its own when they leave no room */
.cow-unit-vitals__below {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  /* up to where the plate's slanted end comes down */
  padding: 5px calc(var(--lean) + 4px) 0 0;
}
.cow-unit-vitals__below > .comm-fx-row { width: auto !important; margin: 0 !important; padding: 0 !important; }
.cow-unit-vitals__target {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  font-size: 14px;
  line-height: 1.2;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
.cow-unit-vitals__target svg { flex: none; width: 14px; height: 14px; overflow: visible; fill: none; }
`;
