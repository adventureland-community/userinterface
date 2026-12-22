import { SLANT, TEXT_OUTLINE } from '../../const/styles';

/** The plate sets `--face-width` and `--face-height` */
/** HP and MP beside the face of someone under crowd control: start and end of each fill */
const STATUS_FILLS: Record<string, { hp: string; mp: string }> = {
  stoned: { hp: '#a09070, #d8d0c0', mp: '#7f7869, #a59d8c' },
  deepfreezed: { hp: '#5ac8ff, #d6f4ff', mp: '#4a7dff, #9dbcff' },
  stunned: { hp: '#ff9a1f, #ffd83d', mp: '#c87830, #f0b070' },
  fingered: { hp: '#a04dff, #e0b8ff', mp: '#6a4fd0, #a08cf0' },
  sleeping: { hp: '#6f83b0, #b4c2e0', mp: '#55608a, #8089b0' },
};

const statusFills = Object.entries(STATUS_FILLS)
  .map(
    ([id, { hp, mp }]) => `.cow-plate-face.is-${id} ~ * {
  --cow-hp-fill: linear-gradient(90deg, ${hp});
  --cow-monster: var(--cow-hp-fill);
  --cow-mp-fill: linear-gradient(90deg, ${mp});
}`,
  )
  .join('\n');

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

/* Crowd control, in the order of HARD_CC. Motion goes in steps: a whole pack can be stunned. */
.cow-plate-face.is-stoned .cow-portrait > * { filter: grayscale(1) sepia(0.35) contrast(0.8); }
.cow-plate-face.is-deepfreezed .cow-portrait > * {
  filter: grayscale(1) sepia(1) hue-rotate(165deg) saturate(2.5) brightness(1.15);
}
.cow-plate-face.is-sleeping .cow-portrait > * { filter: brightness(0.6); }
/* effects reach further to the sides than a head does */
.cow-plate-face:is(.is-stunned, .is-fingered, .is-sleeping) { clip-path: inset(-60px -60px 0 -60px); }
/* sized by the portrait, 40 to 124px; its upper half is room for hats, the head starts below */
.cow-plate-face:is(.is-stunned, .is-fingered, .is-sleeping) .cow-portrait { container-type: size; }
.cow-plate-face:is(.is-stunned, .is-fingered, .is-sleeping) .cow-portrait::after {
  position: absolute;
  z-index: 1;
  font-size: max(11px, 24cqw);
  line-height: 1;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
/* stars swing over the head */
.cow-plate-face.is-stunned .cow-portrait::after {
  content: "★★★";
  top: 30cqh;
  left: 50%;
  color: #ffd83d;
  translate: -50% 0;
  animation: cow-cc-stars 0.5s steps(6) infinite alternate;
}
@keyframes cow-cc-stars { from { transform: translateX(-12%) rotate(-8deg); } to { transform: translateX(12%) rotate(8deg); } }
/* Deep Meditation: a halo breathes behind the head */
.cow-plate-face.is-fingered .cow-portrait::after {
  content: "";
  inset: 0;
  z-index: -1;
  background: radial-gradient(circle 48cqw at 50% 70%, #d9b3ff 35%, #8f4dff 65%, transparent);
  animation: cow-cc-halo 1s steps(8) infinite alternate;
}
@keyframes cow-cc-halo { from { opacity: 0.35; } }
/* Zs drift up from the head */
.cow-plate-face.is-sleeping .cow-portrait::after {
  content: "zZ";
  top: 26cqh;
  right: 2px;
  color: #d0d8e8;
  animation: cow-cc-zs 1.6s steps(12) infinite;
}
@keyframes cow-cc-zs { from { opacity: 0; transform: translateY(60%); } 40% { opacity: 1; } to { opacity: 0; transform: none; } }
${statusFills}
@media (prefers-reduced-motion: reduce) {
  .cow-plate-face .cow-portrait::after { animation: none !important; }
}
`;
