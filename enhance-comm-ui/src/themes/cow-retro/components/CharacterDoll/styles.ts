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
}
.cow-doll__weapon { position: absolute; transform-origin: 50% 100%; }
.cow-doll__weapon .ecu-meter-icon { background: none; border: 0; border-radius: 0; }
.cow-doll__weapon img { image-rendering: pixelated; }
`;
