export const PAPERDOLL_BARS_STYLES = `
.cow-unit-vitals.cow-paperdoll-bars {
  --hp-height: 22px;
  --mp-height: 17px;
  --xp-height: 14px;
  --face-width: 76px;
  /* room for the head over the plate */
  padding-top: 20px;
  --plate-height: calc(var(--face-height) + var(--bar-gap) + var(--xp-height) + 2 * var(--plate-padding));
}
/* a boss has millions of MP to write */
.cow-unit-vitals.cow-paperdoll-bars.is-monster { --face-width: 50px; }
.cow-unit-vitals.cow-paperdoll-bars.is-monster .cow-plate-bar.is-mp { font-size: 11px; }
.cow-unit-vitals.cow-paperdoll-bars.has-no-mp { --mp-height: 0px; }
.cow-unit-vitals.cow-paperdoll-bars.has-no-xp { --xp-height: 0px; }
.cow-paperdoll-bars .cow-plate-face { --face-height: calc(var(--plate-height) - 2 * var(--plate-padding)); }
.cow-paperdoll-bars__stack { display: flex; flex: 1 1 auto; flex-direction: column; gap: var(--bar-gap); min-width: 0; }
.cow-paperdoll-bars .cow-unit-vitals__bars { flex: none; height: var(--face-height); }
.cow-paperdoll-bars .cow-plate-bar.is-xp { height: var(--xp-height); font-size: 11px; }
`;
