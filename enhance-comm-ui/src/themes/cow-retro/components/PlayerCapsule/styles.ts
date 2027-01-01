// After the profile pill the user gave: thin dark capsule with a light rim, no drop
export const PLAYER_CAPSULE_STYLES = `
.cow-player-capsule {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  margin: 0;
  padding: 0 0 0 4px;
  overflow: hidden;
  background: linear-gradient(180deg, #2a2d33, #141619);
  border: 1.5px solid rgb(255 255 255 / 0.22);
  border-radius: 999px;
  color: #fff;
  font-family: var(--ecu-theme-font), pixel, sans-serif;
  text-align: left;
  cursor: pointer;
  pointer-events: auto;
}
.cow-player-capsule:hover,
.cow-player-capsule:focus-visible { outline: 0; border-color: var(--cow-accent); }

/* white class glyph on a rounded square; the red tag on its corner counts the mobs on it */
.cow-player-capsule__badge {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  background: #34373e;
  border-radius: 8px;
}
.cow-player-capsule__badge svg { width: 18px; height: 18px; fill: #fff; }
.cow-player-capsule__aggro {
  position: absolute;
  top: -4px;
  left: -4px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  box-sizing: border-box;
  background: #e8343f;
  border-radius: 7px 7px 7px 2px;
  box-shadow: 0 0 0 1.5px #141619;
  color: #fff;
  font-size: 9px;
  line-height: 14px;
  text-align: center;
}

.cow-player-capsule__text { display: flex; flex-direction: column; min-width: 0; }
.cow-player-capsule__name {
  max-width: 140px;
  overflow: hidden;
  font-size: 16px;
  line-height: 1.05;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cow-player-capsule__sub { color: #8e949c; font-size: 10px; line-height: 1.3; white-space: nowrap; }

.cow-player-capsule__weapon {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  overflow: hidden;
  background: #0d0e10;
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.25);
}
/* the face fills the round end; the capsule's curve crops it */
.cow-player-capsule__face {
  display: grid;
  place-items: end center;
  flex: none;
  width: 44px;
  height: 100%;
  overflow: hidden;
}
`;
