export const UNIT_VITALS_STYLES = `
.cow-unit-vitals {
  display: flex;
  align-items: flex-end;
  width: 100%;
  min-width: 0;
  pointer-events: none;
}
.cow-unit-vitals__column {
  flex: 1 1 auto;
  min-width: 0;
  padding-bottom: 5px;
  transform: rotate(-2deg);
  transform-origin: 0 100%;
}
.cow-unit-vitals.is-level .cow-unit-vitals__column { transform: none; }
.cow-portrait + .cow-unit-vitals__column { margin-left: -10px; }
.cow-unit-vitals__hp { position: relative; }
.cow-unit-vitals__mp { margin-top: -2px; }
`;
