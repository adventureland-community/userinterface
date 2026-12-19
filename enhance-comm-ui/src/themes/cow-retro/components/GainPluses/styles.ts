import { SLANT } from '../../const/styles';

export const GAIN_PLUSES_STYLES = `
.cow-gain-pluses { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
/* as tall as the bars, so the plus at its foot rises by a share of them, out over the plate */
.cow-gain-pluses > span {
  position: absolute;
  top: 0;
  bottom: 0;
  width: var(--size);
  margin-left: calc(var(--size) / -2);
  animation: cow-plus-up 1.1s ease-out both;
}
/* a soft glow, and the sign in it; upright on the slanted plate */
.cow-gain-pluses > span::before,
.cow-gain-pluses > span::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  width: var(--size);
  height: var(--size);
  transform: skewX(${SLANT});
}
.cow-gain-pluses > span::before {
  background: radial-gradient(closest-side, currentColor, transparent);
  opacity: 0.55;
  scale: 2.2;
}
.cow-gain-pluses > span::after {
  background: currentColor;
  clip-path: polygon(34% 0, 66% 0, 66% 34%, 100% 34%, 100% 66%, 66% 66%, 66% 100%, 34% 100%, 34% 66%, 0 66%, 0 34%, 34% 34%);
}
@keyframes cow-plus-up {
  from { opacity: 0; transform: translateY(0); }
  25%, 50% { opacity: 1; }
  to { opacity: 0; transform: translateY(-115%); }
}
@media (prefers-reduced-motion: reduce) {
  .cow-gain-pluses { display: none; }
}
`;
