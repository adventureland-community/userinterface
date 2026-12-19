import { SLANT, TEXT_OUTLINE } from '../../const/styles';

export const CHARACTER_HUD_STYLES = `
.cow-character-hud { --plate-height: 38px; --foot-height: 20px; --foot-width: 196px; --face-width: 36px; --face-height: 30px; text-align: left; }
.cow-character-hud.is-focused { --face-width: 62px; --face-height: calc(30px + var(--foot-height)); }

/* the name beside the head */
.cow-character-hud__title {
  width: 160px;
  padding: 0 0 4px 42px;
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 13px;
  line-height: 1.2;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
.cow-character-hud.is-focused .cow-character-hud__title { width: 100%; padding-left: 92px; font-size: 18px; }

/* level and server under the plate: below the face, or beside the watched one's foot */
.cow-character-hud__where {
  position: absolute;
  top: calc(100% + 4px);
  left: 8px;
  display: flex;
  gap: 5px;
  color: #fff;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
.cow-character-hud.is-focused .cow-character-hud__where { left: calc(var(--foot-width) + 8px); }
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
  /* or the portrait's slanted box would count as content to scroll to */
  contain: layout;
}
.cow-character-hud.is-first .cow-character-hud__plate { border-radius: 8px 0 0 8px; padding-left: 8px; }
.cow-character-hud.is-last .cow-character-hud__plate { border-radius: 0 8px 8px 0; padding-right: 8px; }
.cow-character-hud.is-first.is-last .cow-character-hud__plate { border-radius: 8px; }
.cow-character-hud__foot {
  position: absolute;
  inset: 0 auto auto 0;
  width: var(--foot-width);
  height: calc(var(--plate-height) + var(--foot-height));
  background: #000;
  border-radius: 0 0 8px 8px;
}

.cow-character-hud__bars { position: relative; flex: none; width: 110px; height: 30px; }
.cow-character-hud.is-focused .cow-character-hud__bars { width: 232px; }

.cow-character-hud__missing {
  height: 100%;
  background: repeating-linear-gradient(90deg, #34363b 0 7px, #26282c 7px 14px);
  border-radius: 3px;
  color: #c9ccd2;
  font-size: 13px;
  line-height: 30px;
  text-align: center;
}

.cow-character-hud .cow-plate-bar { position: absolute; inset: 0 0 auto 0; height: 14px; }
.cow-character-hud .cow-plate-bar.is-mp { inset: auto 0 0 0; height: 12px; }
/* the watched one's HP fills the plate, then steps up to let MP in under it */
.cow-character-hud.is-focused .cow-plate-bar.is-hp {
  height: 30px;
  clip-path: polygon(0 0, 100% 0, 100% 14px, 52% 14px, 50% 18px, 50% 100%, 0 100%);
}
.cow-character-hud.is-focused .cow-plate-bar.is-mp { left: 52%; }

.cow-character-hud__numbers {
  position: absolute;
  top: 33px;
  left: 0;
  color: #fff;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
}
`;
