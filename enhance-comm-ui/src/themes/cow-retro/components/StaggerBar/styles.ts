import { TEXT_OUTLINE } from '../../const/styles';

const FRAME_SHAPE = `polygon(
  0 var(--taper-top),
  100% 0,
  calc(100% - var(--cut-bottom)) 100%,
  0 calc(100% - var(--taper-bottom))
)`;

export const STAGGER_BAR_STYLES = `
.cow-stagger-bar {
  --frame-width: 2px;
  --fill: var(--cow-mp);
  --glow: transparent;
  position: relative;
}
.cow-stagger-bar.is-hp { --fill: var(--cow-hp-fill); --glow: var(--cow-hp-glow); }
.cow-stagger-bar.is-monster { --fill: var(--cow-monster); }
.cow-stagger-bar.is-focused {
  --frame-width: 3px;
  --frame-color: var(--cow-neon);
  filter: drop-shadow(0 0 3px var(--cow-neon));
}

.cow-stagger-bar__frame,
.cow-stagger-bar__track,
.cow-stagger-bar__glow,
.cow-stagger-bar__shimmer,
.cow-stagger-bar__segments {
  position: absolute;
  inset: 0;
}
.cow-stagger-bar__frame {
  background: var(--frame-color, #000);
  clip-path: ${FRAME_SHAPE};
}
.cow-stagger-bar__track {
  inset: var(--frame-width);
  background: rgb(11 13 16 / 0.85);
  clip-path: ${FRAME_SHAPE};
}
.cow-stagger-bar__glow { filter: drop-shadow(0 0 3px var(--glow)); }

.cow-stagger-bar__twin,
.cow-stagger-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: calc(var(--ratio) * 100%);
  /* the leading edge keeps the frame's slope */
  clip-path: polygon(0 0, 100% 0, calc(100% - var(--cut-bottom)) 100%, 0 100%);
}
.cow-stagger-bar__twin { background: rgb(255 255 255 / 0.85); transition: width 600ms ease-out; }
.cow-stagger-bar__fill { background: var(--fill); transition: width 50ms ease-out; }
.is-rising > .cow-stagger-bar__track .cow-stagger-bar__twin {
  background: var(--fill);
  opacity: 0.5;
  transition-duration: 50ms;
}
.is-rising > .cow-stagger-bar__track .cow-stagger-bar__fill { transition-duration: 600ms; }

/* damage and heals still in the air */
.cow-stagger-bar__ghost { position: absolute; top: 0; bottom: 0; }
.cow-stagger-bar__ghost.is-damage { background: rgb(255 255 255 / 0.75); }
.cow-stagger-bar__ghost.is-heal { background: rgb(70 220 120 / 0.75); }

.cow-stagger-bar__shimmer {
  background: linear-gradient(110deg, transparent 35%, rgb(255 255 255 / 0.45) 50%, transparent 65%);
  background-size: 200% 100%;
  animation: cow-shimmer 2.4s linear infinite;
}
.cow-stagger-bar__segments {
  background-image: linear-gradient(90deg, transparent calc(100% - 2px), var(--cow-ink) 0);
  transform: skewX(-25deg);
}
.cow-stagger-bar__label {
  position: absolute;
  inset: 0 auto 0 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: #fff;
  font-size: 13px;
  line-height: 1;
  pointer-events: none;
  ${TEXT_OUTLINE}
}

@keyframes cow-shimmer {
  from { background-position: 150% 0; }
  to { background-position: -50% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .cow-stagger-bar__shimmer { animation: none; }
  .cow-stagger-bar__twin, .cow-stagger-bar__fill { transition: none; }
}
`;
