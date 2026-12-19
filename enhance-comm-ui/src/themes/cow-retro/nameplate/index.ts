import {
  getGraphicsData,
  isNameBandShape,
  textVisualHeight,
  type GraphicsLike,
  type TextNodeLike,
} from '../../../host/nameplateStyle';
import { resolveClassColor } from '../../../lib/colors';
import { GAME_FONT } from '../../const/theme';
import { themeFont } from '../../helpers/themeFont';
import { themeFontWeight } from '../../helpers/themeFontWeight';
import type { TNameplateTheme } from '../../types';
import { pixiFont } from '../helpers/pixiFont';

// what the stock client paints beside a player's name unless they are away
const STOCK_ONLINE = 0x6ec344;
// texels per pixel: one blurs while a name moves, more than two get skipped and thin the letters
const OVERSAMPLING = 2;
const MAX_FONT_SIZE = 256;

const INK = 0x0b0d10;
const INK_CSS = '#0b0d10';
const OUTLINE_WIDTH = 2;
const TAG_HEIGHT = 10;
// below the middle of the name
const ONLINE_LINE_OFFSET = 5;
// the pixel font reads small at stock's size
const PIXEL_NAME_SCALE = 1.25;
const TAG_PADDING = 4;
const TAG_SLANT = 2;
// combat text counts up from 0, and far from here
const ABOVE_COMBAT_TEXT = 1e9;

type TText = TextNodeLike & {
  x: number;
  y: number;
  width: number;
  height: number;
  style: Record<string, unknown>;
  scale: { x: number; y: number };
};
type TGraphics = GraphicsLike & {
  children: TText[];
  addChildAt: (child: unknown, index: number) => void;
  lineStyle: (width: number, color: number) => void;
  beginFill: (color: number) => void;
  drawPolygon: (points: number[]) => void;
  drawRect: (x: number, y: number, width: number, height: number) => void;
  endFill: () => void;
};

const dressed = new WeakSet<object>();

const isText = (node: TText) => typeof node.text === 'string' && !!node.style;

const toTint = (color: string) => parseInt(color.slice(1), 16);

/** Takes stock's name band out, its HP, MP and stand stay. @returns whether it said online */
const removeNameBand = (plate: TGraphics) => {
  const shapes = getGraphicsData(plate) ?? [];
  let isOnline = false;
  for (let i = shapes.length - 1; i >= 0; i--) {
    const { shape, fillColor } = shapes[i];
    if (!shape || !isNameBandShape(shape.y ?? 0, shape.height ?? 0)) continue;
    isOnline = isOnline || fillColor === STOCK_ONLINE;
    shapes.splice(i, 1);
  }
  plate.dirty = (plate.dirty ?? 0) + 1;
  plate.clearDirty = (plate.clearDirty ?? 0) + 1;
  return isOnline;
};

/** Pixels a name gets per map pixel at the current zoom */
const readZoom = (root: TextNodeLike) => {
  const { map, renderer } = window as any;
  const tagScale = Number((root as { scale?: { x?: number } }).scale?.x) || 1;
  return (Number(map?.scale?.x) || 1) * (Number(renderer?.resolution) || 1) * tagScale;
};

/**
 * The font size to draw a text of `size` map pixels with. Stock draws 64 px at any zoom and has the
 * graphics card shrink it, which skips parts of the letters.
 */
export const fontSizeAt = (size: number, zoom: number) =>
  Math.min(MAX_FONT_SIZE, Math.max(size, Math.round(size * zoom * OVERSAMPLING)));

/** Restyles a text where it stands: an outline makes its box grow around the glyphs */
const styleText = (text: TText, fill: string, outlineWidth: number, zoom: number) => {
  const middle = text.y + textVisualHeight(text) / 2;
  const size = Number(text.style.fontSize) * text.scale.y;
  const fontSize = fontSizeAt(size, zoom);
  text.scale.x = text.scale.y = size / fontSize;
  Object.assign(text.style, {
    fontSize,
    fontFamily: pixiFont(),
    fontWeight: themeFontWeight(),
    fill,
    stroke: INK_CSS,
    strokeThickness: outlineWidth / text.scale.y,
    lineJoin: 'round',
    dropShadow: false,
  });
  text.updateText?.();
  text.y = middle - textVisualHeight(text) / 2;
  return middle;
};

/** Grows the name about its middle, and moves the level and class letter out of its way */
const growName = (name: TText, labels: TText[]) => {
  const growth = (name.width * (PIXEL_NAME_SCALE - 1)) / 2;
  name.y -= (textVisualHeight(name) * (PIXEL_NAME_SCALE - 1)) / 2;
  name.scale.x *= PIXEL_NAME_SCALE;
  name.scale.y *= PIXEL_NAME_SCALE;
  labels.forEach((label) => (label.x += Math.sign(label.x - name.x) * growth));
};

/** The level tag's slanted shape, around a name */
const drawTag = (tag: TGraphics, name: TText, middle: number, color: string) => {
  const half = name.width / 2 + TAG_PADDING;
  const top = middle - TAG_HEIGHT / 2;
  const bottom = middle + TAG_HEIGHT / 2;
  const shape = [
    name.x - half + TAG_SLANT,
    top,
    name.x + half,
    top,
    name.x + half - TAG_SLANT,
    bottom,
    name.x - half,
    bottom,
    // back to the start, or WebGL leaves out the left side of the outline
    name.x - half + TAG_SLANT,
    top,
  ];
  // the fill goes over the outline, which keeps its outer half
  for (const outlineWidth of [2, 0]) {
    tag.lineStyle(outlineWidth, INK);
    tag.beginFill(toTint(color));
    tag.drawPolygon([...shape]);
    tag.endFill();
  }
};

/** Combat text passes behind the names, and other names behind the own ones */
const raiseAboveCombatText = (root: TextNodeLike, isOwn: boolean) => {
  const { use_layers: usesLayers, text_layer: layer } = window as any;
  if (!layer) return;
  const node = root as Record<string, unknown>;
  if (usesLayers) node.parentGroup = layer;
  node.displayGroup = layer;
  node.zIndex = ABOVE_COMBAT_TEXT + Number(isOwn);
  node.zOrder = -(node.zIndex as number);
};

const drawOnlineLine = (line: TGraphics, name: TText, middle: number) => {
  const width = name.width;
  const top = middle + ONLINE_LINE_OFFSET;
  line.beginFill(INK);
  line.drawRect(name.x - width / 2 - 0.5, top - 0.5, width + 1, 2);
  line.endFill();
  line.beginFill(STOCK_ONLINE);
  line.drawRect(name.x - width / 2, top, width, 1);
  line.endFill();
};

/**
 * Names on the map as on caracAL's: own characters in a slanted tag of their class's colour, which
 * no combat text looks like; the others in outlined text, underlined in green while they are online
 */
export const nameplate: TNameplateTheme = {
  fontFamily: pixiFont,
  dressNameplate: (root, { ctype, isOwn }) => {
    const plate = root.children?.[0] as unknown as TGraphics | undefined;
    const Graphics = window.PIXI?.Graphics as (new () => TGraphics) | undefined;
    if (!plate || !Graphics || dressed.has(plate)) return;
    // the name comes first, a level and a class letter can follow
    const [name, ...labels] = plate.children.filter(isText);
    if (!name) return;
    dressed.add(plate);

    const isOnline = removeNameBand(plate);
    const color = resolveClassColor(ctype);
    if (themeFont() === GAME_FONT) growName(name, labels);
    // a zoom rebuilds every name tag, so this one never sees another
    const zoom = readZoom(root);
    labels.forEach((label) => styleText(label, '#ffffff', OUTLINE_WIDTH, zoom));
    const middle = styleText(name, isOwn ? INK_CSS : color, isOwn ? 0 : OUTLINE_WIDTH, zoom);
    const backdrop = new Graphics();
    if (isOwn) drawTag(backdrop, name, middle, color);
    else if (isOnline) drawOnlineLine(backdrop, name, middle);
    plate.addChildAt(backdrop, 0);
    raiseAboveCombatText(root, isOwn);
  },
};
