import type { FloaterMeta, FloaterText } from '../../../../host/combatText';
import { ICON_GAP, ICON_SIZE } from '../const';

import { skinsOf } from './floaterLabel';
import { withSkinIcon } from './skinIcon';

type TDress = {
  /** unscaled size, icons included */
  width: number;
  height: number;
  /** how far the icons push the glyphs right */
  shift: number;
  skins: string;
  icons: FloaterText[];
  /** the text itself, over a white copy that shows as a rim around it */
  face?: FloaterText;
};

const dresses = new WeakMap<FloaterText, TDress>();

export const dressOf = (text: FloaterText) => dresses.get(text);

/** The selected character's own numbers: the text turns white and thicker, its copy goes on top */
const addRim = (text: FloaterText, { style }: FloaterMeta) => {
  const Text = window.PIXI?.Text as
    (new (text: string, style?: unknown) => FloaterText) | undefined;
  if (!style || !Text) return undefined;
  const face = new Text('', style);
  face.anchor?.set?.(0.5, 0.5);
  face.roundPixels = false;
  text.addChild?.(face);
  const { fillGradientStops: _gradientStops, ...rimStyle } = style;
  text.style = {
    ...rimStyle,
    fill: '#ffffff',
    stroke: '#ffffff',
    strokeThickness: style.strokeThickness * 2,
  };
  text.updateText?.();
  return face;
};

/** Keeps a text's rim and game icons in step with what it says */
export const dressFloater = (text: FloaterText, meta: FloaterMeta) => {
  let dress = dresses.get(text);
  if (!dress) {
    dress = { width: 0, height: 0, shift: 0, skins: '', icons: [] };
    if (meta.mine) dress.face = addRim(text, meta);
    dresses.set(text, dress);
  }

  const { texture, anchor, style } = text as any;
  const glyphs = texture?.width ? texture : text.getLocalBounds?.();
  const { width = 0, height = 0 } = glyphs ?? {};
  // foot labels hang from their anchor, floaters stand on it
  const isFootLabel = anchor?.y === 0;
  const middle = isFootLabel ? height / 2 : -height / 2;
  if (dress.face) {
    dress.face.text = text.text;
    dress.face.updateText?.();
    dress.face.y = middle;
  }

  const fontSize = Number(style?.fontSize) || 14;
  const iconSize = fontSize * ICON_SIZE;
  const skins = skinsOf(meta);
  const iconSpace = skins.length && skins.length * iconSize + fontSize * ICON_GAP;
  dress.width = width + iconSpace;
  dress.height = Math.max(height, skins.length && iconSize);
  dress.shift = iconSpace / 2;

  // the glyphs are centered on the text's origin, icons go to their left
  const seatIcon = (icon: FloaterText, index: number) => {
    icon.x = -width / 2 - iconSpace + (index + 0.5) * iconSize;
    icon.y = middle;
  };
  if (skins.join() !== dress.skins) {
    const wanted = skins.join();
    dress.icons.forEach((icon) => {
      text.removeChild?.(icon);
      icon.destroy?.();
    });
    Object.assign(dress, { skins: wanted, icons: [] });
    skins.forEach((skin, index) =>
      withSkinIcon(skin, iconSize, (icon) => {
        // the text may be gone, or say something else, by the time its sheet loads
        if (!text.parent || dress!.skins !== wanted) return icon.destroy?.();
        dress!.icons[index] = icon;
        text.addChild?.(icon);
        seatIcon(icon, index);
      }),
    );
  }
  dress.icons.forEach(seatIcon);
  if (isFootLabel) text.x = dress.shift * (text.scale?.x ?? 1);
};
