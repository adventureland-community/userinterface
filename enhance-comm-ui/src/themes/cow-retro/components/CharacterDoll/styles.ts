export const CHARACTER_DOLL_STYLES = `
.cow-doll {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background:
    radial-gradient(70% 12% at 50% 90%, rgb(0 0 0 / 0.75), transparent),
    radial-gradient(90% 60% at 50% 85%, color-mix(in srgb, var(--doll-color) 55%, transparent), transparent),
    repeating-linear-gradient(110deg, rgb(255 255 255 / 0.04) 0 8px, transparent 8px 20px),
    var(--cow-ink);
  border-bottom: 3px solid var(--doll-color);
  image-rendering: pixelated;
}
.cow-doll__figure {
  position: absolute;
  inset: 0 0 16px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  line-height: 0;
  /* a weapon in front of the body stays below what is around the stage */
  isolation: isolate;
}
/* on its weapon, in the air */
.cow-doll__figure.is-flying { bottom: 36px; animation: cow-doll-hover 1.6s ease-in-out infinite alternate; }
/* the sprite has a shadow drawn around its feet: below the knees only the legs stay */
.cow-doll__figure.is-flying > :last-child {
  --knees: calc(100% - 24px);
  --soles: calc(100% - 4px);
  clip-path: polygon(0 0, 100% 0, 100% var(--knees), 96px var(--knees), 96px var(--soles), 68px var(--soles), 68px var(--knees), 0 var(--knees));
}
@keyframes cow-doll-hover { to { transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) {
  .cow-doll__figure.is-flying,
  .cow-doll__weapon.is-swinging { animation: none; }
}
/* wider than its stage, and a squeezed sprite slides off the middle */
.cow-doll__figure > * { flex: none; }
.cow-doll__weapon { position: absolute; }
.cow-doll__weapon.is-swinging { animation: cow-doll-swing 0.9s ease-in-out infinite alternate; }
@keyframes cow-doll-swing { to { rotate: var(--swing); } }
.cow-doll__glow { position: absolute; max-width: none; }
.cow-doll__weapon .ecu-meter-icon { background: none; border: 0; border-radius: 0; }
.cow-doll__weapon img { image-rendering: pixelated; }
`;
