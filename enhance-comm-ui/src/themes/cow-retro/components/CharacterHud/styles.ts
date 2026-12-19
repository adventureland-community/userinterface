import { TEXT_OUTLINE } from '../../const/styles';

const SLANT = '20deg';

export const CHARACTER_HUD_STYLES = `
.cow-character-hud { --plate-height: 38px; --foot-height: 20px; text-align: left; }

/* name, level and server beside the head; what does not fit the line goes under it */
.cow-character-hud__title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 6px;
  width: 146px;
  padding: 0 0 4px 52px;
  box-sizing: border-box;
  color: #fff;
  font-size: 13px;
  line-height: 1.2;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
.cow-character-hud.is-focused .cow-character-hud__title { width: 100%; padding-left: 92px; }
.cow-character-hud__name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; font-size: 15px; }
.cow-character-hud.is-focused .cow-character-hud__name { font-size: 18px; }
.cow-character-hud__server { color: var(--cow-accent); }
.cow-character-hud__server.is-other { color: #f3a05d; }

/* everything on the plate leans with it */
.cow-character-hud__plate {
  position: relative;
  display: flex;
  gap: 6px;
  height: var(--plate-height);
  /* a sliver wider than the slot, so neighbours leave no seam */
  margin-right: -1px;
  padding: 4px 4px 4px 5px;
  box-sizing: border-box;
  background: #000;
  transform: skewX(-${SLANT});
  transform-origin: 0 0;
}
.cow-character-hud.is-first .cow-character-hud__plate { border-radius: 8px 0 0 8px; padding-left: 8px; }
.cow-character-hud.is-last .cow-character-hud__plate { border-radius: 0 8px 8px 0; padding-right: 8px; }
.cow-character-hud.is-first.is-last .cow-character-hud__plate { border-radius: 8px; }
.cow-character-hud__foot {
  position: absolute;
  inset: 0 auto auto 0;
  width: 190px;
  height: calc(var(--plate-height) + var(--foot-height));
  background: #000;
  border-radius: 0 0 8px 8px;
}

.cow-character-hud__face {
  --face-height: 30px;
  position: relative;
  flex: none;
  width: 36px;
  height: var(--face-height);
  background: linear-gradient(160deg, var(--class-color), #23262c 75%);
  border-radius: 3px;
  /* cuts the sprite off at the slot's bottom only, the head may stick out above */
  clip-path: inset(-60px -16px 0 -16px);
}
.cow-character-hud.is-focused .cow-character-hud__face {
  --face-height: calc(30px + var(--foot-height));
  width: 62px;
}
.cow-character-hud__face .cow-portrait {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%) skewX(${SLANT});
  /* straightened about the slot's middle, so it stays centered in it */
  transform-origin: 50% calc(100% - var(--face-height) / 2);
}
.cow-character-hud.is-unseen .cow-character-hud__face { filter: grayscale(1) brightness(0.6); }

.cow-character-hud__bars { position: relative; flex: none; width: 96px; height: 30px; }
.cow-character-hud.is-focused .cow-character-hud__bars { width: 208px; }

.cow-plate-bar {
  position: absolute;
  inset: 0 0 auto 0;
  height: 14px;
  overflow: hidden;
  background: #47484c;
  border-radius: 3px;
}
.cow-plate-bar.is-hp { --fill: linear-gradient(90deg, #00ff47, #b4f51a 60%, #f4ff00); }
.cow-plate-bar.is-mp {
  --fill: linear-gradient(90deg, #a9a6ff, #f2b5dc);
  inset: auto 0 0 0;
  height: 12px;
}
/* the watched one's HP fills the plate, then steps up to let MP in under it */
.is-focused .cow-plate-bar.is-hp {
  height: 30px;
  clip-path: polygon(0 0, 100% 0, 100% 14px, 52% 14px, 50% 18px, 50% 100%, 0 100%);
}
.is-focused .cow-plate-bar.is-mp { left: 52%; }
.cow-plate-bar__twin, .cow-plate-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: calc(var(--ratio) * 100%);
}
/* a drop snaps the bar and drains a white twin, a gain snaps a faded twin and fills the bar */
.cow-plate-bar__twin { background: #fff; transition: width 600ms ease-out; }
.cow-plate-bar__fill { background: var(--fill); transition: width 50ms ease-out; }
.is-rising > .cow-plate-bar__twin { background: var(--fill); opacity: 0.5; transition-duration: 50ms; }
.is-rising > .cow-plate-bar__fill { transition-duration: 600ms; }

.cow-character-hud__numbers {
  position: absolute;
  top: 33px;
  left: 0;
  color: #fff;
  font-size: 15px;
  line-height: 1;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .cow-plate-bar__twin, .cow-plate-bar__fill { transition: none; }
}
`;
