import type { FloaterMeta, FloaterText } from '../../../host/combatText';
import { ICON_SIZE, ICON_TUCK, RIMMED_ICON_SIZE } from '../const';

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
  /** for the text as it is now: an icon may load after it changed */
  seatIcon?: (icon: FloaterText, index: number) => void;
  /** the text itself, over a white copy that shows as a rim around it */
  face?: FloaterText;
  /** what it wears, to notice a new one */
  style?: FloaterMeta['style'];
};

const dresses = new WeakMap<FloaterText, TDress>();

export const dressOf = (text: FloaterText) => dresses.get(text);

/** The text once more, to go over a white one */
const addFace = (text: FloaterText, { style }: FloaterMeta) => {
  const Text = window.PIXI?.Text as
    (new (text: string, style?: unknown) => FloaterText) | undefined;
  if (!style || !Text) return undefined;
  const face = new Text('', style);
  face.anchor?.set?.(0.5, 0.5);
  face.roundPixels = false;
  text.addChild?.(face);
  return face;
};

/** The watched character's own numbers: the text turns white and thicker, its face goes on top */
const applyStyle = (text: FloaterText, dress: TDress, style: NonNullable<FloaterMeta['style']>) => {
  dress.style = style;
  if (dress.face) {
    const { fillGradientStops: _gradientStops, ...rimStyle } = style;
    dress.face.style = style;
    text.style = {
      ...rimStyle,
      fill: '#ffffff',
      stroke: '#ffffff',
      strokeThickness: style.strokeThickness * 2,
    };
  } else {
    text.style = style;
  }
  text.updateText?.();
};

/** Keeps a text's rim and game icons in step with what it says */
export const dressFloater = (text: FloaterText, meta: FloaterMeta) => {
  let dress = dresses.get(text);
  if (!dress) {
    dress = { width: 0, height: 0, shift: 0, skins: '', icons: [] };
    if (meta.mine) dress.face = addFace(text, meta);
    // a fresh text has its style, unless it is to become the rim
    else dress.style = meta.style;
    dresses.set(text, dress);
  }

  if (meta.style && meta.style !== dress.style) applyStyle(text, dress, meta.style);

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
  const iconSize = fontSize * (dress.face ? RIMMED_ICON_SIZE : ICON_SIZE);
  const skins = skinsOf(meta);
  const iconSpace = skins.length * iconSize;
  dress.width = width + iconSpace;
  dress.height = Math.max(height, skins.length && iconSize);
  dress.shift = iconSpace / 2;

  // the glyphs are centered on the text's origin; icons go to their left, narrow ones right up to them
  const seatIcon = (icon: FloaterText & { width?: number }, index: number) => {
    const right = fontSize * ICON_TUCK - width / 2 - (skins.length - 1 - index) * iconSize;
    icon.x = right - (icon.width ?? iconSize) / 2;
    icon.y = middle;
  };
  dress.seatIcon = seatIcon;
  if (skins.join() !== dress.skins) {
    const wanted = skins.join();
    dress.icons.forEach((icon) => {
      text.removeChild?.(icon);
      icon.destroy?.();
    });
    Object.assign(dress, { skins: wanted, icons: [] });
    skins.forEach((skin, index) =>
      withSkinIcon(skin, iconSize, !!dress!.face, (icon) => {
        // the text may be gone, or say something else, by the time its sheet loads
        if (!text.parent || dress!.skins !== wanted) return icon.destroy?.();
        dress!.icons[index] = icon;
        text.addChild?.(icon);
        dress!.seatIcon!(icon, index);
      }),
    );
  }
  dress.icons.forEach(seatIcon);
  if (isFootLabel) text.x = dress.shift * (text.scale?.x ?? 1);
};
