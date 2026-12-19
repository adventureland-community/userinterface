import { TEXT_OUTLINE } from '../../const/styles';

export const PLATE_BAR_STYLES = `
.cow-plate-bar {
  position: relative;
  overflow: hidden;
  background: #47484c;
  border-radius: 3px;
}
.cow-plate-bar.is-hp { --fill: var(--cow-hp-fill); }
.cow-plate-bar.is-mp { --fill: var(--cow-mp-fill); }
.cow-plate-bar.is-monster { --fill: var(--cow-monster); }
.cow-plate-bar__twin, .cow-plate-bar__fill {
  position: absolute;
  inset: 0;
  /* not width: that would lay out and repaint the page in every frame of every bar */
  transform-origin: 0 0;
}
.cow-plate-bar__twin { background: #fff; transition: transform 600ms ease-out; }
/* a drop snaps; only a gain fills slowly */
.cow-plate-bar__fill { background: var(--fill); }
.is-rising > .cow-plate-bar__twin { background: var(--fill); opacity: 0.5; transition: none; }
.has-trail.is-rising > .cow-plate-bar__fill { transition: transform 600ms ease-out; }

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
  .cow-plate-bar > .cow-plate-bar__twin, .cow-plate-bar > .cow-plate-bar__fill { transition: none; }
}
`;
