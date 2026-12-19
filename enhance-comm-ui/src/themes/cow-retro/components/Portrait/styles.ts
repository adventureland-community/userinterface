export const PORTRAIT_STYLES = `
.cow-portrait {
  flex: none;
  overflow: hidden;
  line-height: 0;
  image-rendering: pixelated;
}
.cow-portrait.is-monster {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: visible;
}
/* stacked 2px shadows draw a hard edge that follows the sprite's shape */
.cow-portrait.is-focused {
  filter:
    drop-shadow(2px 0 0 var(--cow-neon))
    drop-shadow(-2px 0 0 var(--cow-neon))
    drop-shadow(0 2px 0 var(--cow-neon))
    drop-shadow(0 -2px 0 var(--cow-neon));
}
`;
