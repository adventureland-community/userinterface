import { SLANT } from '../../const/styles';

/** The plate sets `--face-width` and `--face-height` */
export const PLATE_FACE_STYLES = `
.cow-plate-face {
  position: relative;
  flex: none;
  width: var(--face-width);
  height: var(--face-height);
  background: linear-gradient(160deg, var(--class-color), #23262c 75%);
  border-radius: 3px;
  /* cuts the sprite off at the slot's bottom only, the head may stick out above */
  clip-path: inset(-60px -16px 0 -16px);
}
.cow-plate-face .cow-portrait {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%) skewX(${SLANT});
  /* straightened about the slot's middle, so it stays centered in it */
  transform-origin: 50% calc(100% - var(--face-height) / 2);
}
`;
