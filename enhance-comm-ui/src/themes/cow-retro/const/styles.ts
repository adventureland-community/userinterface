/** How far everything on a plate leans */
export const SLANT = '20deg';

/** HP fills its plate, then steps up past the middle to let MP in under it; `--hp-height` is the step */
export const HP_STEP =
  'clip-path: polygon(0 0, 100% 0, 100% var(--hp-height), 52% var(--hp-height), 50% calc(var(--hp-height) + 4px), 50% 100%, 0 100%);';

/** An outline around the glyphs, not over them */
export const TEXT_OUTLINE = '-webkit-text-stroke: 3px var(--cow-ink); paint-order: stroke fill;';

/** How long a buff or debuff takes to come in or leave */
export const EFFECT_FADE_MS = 200;
