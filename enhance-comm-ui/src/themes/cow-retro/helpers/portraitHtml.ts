import { getG } from '../../../host/al';

export type TLook = { skin?: string; cx?: any; rip?: boolean };

// sprite pixels: a character is about 36 tall, the rest is room for hats
const SHOWN_HEIGHT = 28;
const FULL_HEIGHT = 42;
const MONSTER_SCALE = 1.5;
// from here on, a larger portrait also enlarges small monsters
const MONSTER_BASE_SIZE = 48;
// sheet rows, as the client picks them
const FACING_DOWN = 0;
const FACING_RIGHT = 2;

// built like a character, but without the game's own `humanoid` flag
const MORE_HUMANOIDS = new Set([
  'mummy',
  'nerfedmummy',
  'skeletor',
  'zombie',
  'ghoul',
  'dryad',
  'goblin',
  'gredpro',
  'ggreenpro',
  'gbluepro',
  'gpurplepro',
  'd_wiz',
  'mrpumpkin',
  'mrgreen',
]);

/** Has a character's frame, with the head in the same place, so its portrait can show just that */
export const isHumanoid = (mtype: string) =>
  MORE_HUMANOIDS.has(mtype) || !!(getG()?.monsters as any)?.[mtype]?.humanoid;

/** The client's sprite, cut off below the shoulders by a box `size` high */
export const characterPortraitHtml = ({ skin, cx, rip }: TLook, size: number) => {
  if (!skin || typeof window.sprite !== 'function') return '';
  const scale = size / SHOWN_HEIGHT;
  const options = {
    // sprite() edits the cx it is given
    cx: typeof cx === 'string' ? cx : { ...cx },
    rip,
    scale,
    width: size,
    height: rip ? size : Math.round(FULL_HEIGHT * scale),
    j: rip ? FACING_DOWN : FACING_RIGHT,
  };
  return window.sprite(skin, options) || '';
};

/** A whole character facing the viewer, or to the right, its feet on the bottom edge */
export const characterDollHtml = (
  { skin, cx, rip }: TLook,
  scale: number,
  isSideways = false,
) => {
  if (!skin || typeof window.sprite !== 'function') return '';
  const options = {
    // sprite() edits the cx it is given
    cx: typeof cx === 'string' ? cx : { ...cx },
    rip,
    scale,
    // room for wings
    width: 40 * scale,
    height: (FULL_HEIGHT + 4) * scale,
    j: isSideways && !rip ? FACING_RIGHT : FACING_DOWN,
  };
  return window.sprite(skin, options) || '';
};

/** A whole monster, shrunk to fit; small ones stay smaller than big ones */
export const monsterPortraitHtml = (mtype: string, size: number) => {
  if (typeof window.sprite !== 'function') return '';
  const scale = MONSTER_SCALE * Math.max(1, size / MONSTER_BASE_SIZE);
  const options = { scale, full: true, overflow: true, j: FACING_RIGHT };
  const html = window.sprite(mtype, options) || '';
  const box = /height: ?([\d.]+)px; width: ?([\d.]+)px/.exec(html);
  if (!box) return html;
  const fit = Math.min(1, (size * 0.9) / Math.max(Number(box[1]), Number(box[2])));
  return `<div style="transform: scale(${fit}); transform-origin: 50% 100%">${html}</div>`;
};
