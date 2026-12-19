import { TEXT_OUTLINE } from '../../const/styles';
import { SLIDE_MS } from '../../helpers/barSlide';

export const PLATE_BAR_STYLES = `
.cow-plate-bar {
  position: relative;
  background: var(--track);
  --track: #47484c;
  border-radius: 3px;
  /* a slide has square corners */
  overflow: hidden;
}
.cow-plate-bar.is-hp { --fill: var(--cow-hp-fill); }
.cow-plate-bar.is-mp { --fill: var(--cow-mp-fill); }
.cow-plate-bar.is-xp { --fill: var(--cow-xp-fill); }
.cow-plate-bar.is-monster { --fill: var(--cow-monster); }
.cow-plate-bar__fill {
  position: absolute;
  inset: 0;
  background: var(--fill);
  border-radius: inherit;
  /* not width: that would lay out the page on every hit */
  transform-origin: 0 0;
}
/* what a hit took, in white; over a gain the empty track draws back, so the fill grows */
.cow-plate-bar__slide {
  position: absolute;
  top: 0;
  bottom: 0;
  /* clipped in steps, not a smooth transform: that gives every moving bar its own GPU layer */
  clip-path: var(--gone);
  animation: cow-bar-slide ${SLIDE_MS}ms steps(12);
}
.cow-plate-bar__slide.is-loss { --gone: inset(0 100% 0 0); background: #fff; }
/* a pixel wider, or the fill's blurred end shows behind it */
.cow-plate-bar__slide.is-gain { --gone: inset(0 0 0 100%); padding-right: 1px; box-sizing: content-box; background: var(--track); }
@keyframes cow-bar-slide { from { clip-path: inset(0); } to { clip-path: var(--gone); } }

/* damage and heals still in the air */
.cow-plate-bar__ghost { position: absolute; top: 0; bottom: 0; }
.cow-plate-bar__ghost.is-damage { background: rgb(255 255 255 / 0.75); }
.cow-plate-bar__ghost.is-heal { background: rgb(70 220 120 / 0.85); }

.cow-plate-bar__label {
  position: absolute;
  inset: 0 6px 0 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: #fff;
  line-height: 1;
  pointer-events: none;
  ${TEXT_OUTLINE}
}
@media (prefers-reduced-motion: reduce) {
  .cow-plate-bar__slide { animation: none; }
}
`;
