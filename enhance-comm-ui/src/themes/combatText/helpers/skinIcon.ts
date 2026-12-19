import { getG } from '../../../host/al';
import type { FloaterText } from '../../../host/combatText';
import { OUTLINE } from '../../../lib/floatTextStyle';
import { positionsForSkin } from '../../../lib/gameIcon';

/** Names the coin stack of the client's gold animation; its `gold` icon is a bar */
export const COINS = 'coins';

// skill art sits on near-black
const BACKDROP_MAX = 40;
// of the art's pixels: about as wide as the rim of the number beside it
const RIM_WIDTH = 2;

type TSheetCell = { file: string; size: number; column: number; row: number };
type TIcon = { texture: unknown; width: number; height: number };
type TPixi = {
  Sprite: new (texture: unknown) => FloaterText & { width: number; height: number };
  Texture: { from: (source: HTMLCanvasElement) => { baseTexture: { scaleMode: unknown } } };
  SCALE_MODES: { NEAREST: unknown };
};

const images = new Map<string, Promise<HTMLImageElement>>();
const icons = new Map<string, Promise<TIcon>>();
const iconUrls = new Map<string, Promise<string>>();

export const sheetCellOf = (skin: string): TSheetCell | undefined => {
  const G = getG() as any;
  if (skin === COINS) {
    const file = G?.animations?.gold?.file;
    return file && { file, size: 20, column: 0, row: 0 };
  }
  const found = G?.positions && G.imagesets && positionsForSkin(G, skin);
  if (!found) return undefined;
  const { pos, pack } = found;
  return { file: pack.file, size: pack.size, column: pos[1], row: pos[2] };
};

export const hasSkin = (skin: string | undefined): skin is string => !!skin && !!sheetCellOf(skin);

export const loadImage = (file: string) => {
  if (!images.has(file)) {
    const loading = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      // from the page's own host, so the pixels may be read back
      image.src = file;
    });
    images.set(file, loading);
  }
  return images.get(file)!;
};

/** Clears the black reaching in from the border; dark parts inside the art stay */
const clearBackdrop = ({ data }: ImageData, size: number) => {
  // item icons are cut out already, and their dark edges must stay
  if (!data[3]) return;
  const queue: [number, number][] = [];
  for (let i = 0; i < size; i++) queue.push([i, 0], [i, size - 1], [0, i], [size - 1, i]);
  const seen = new Set<number>();
  while (queue.length) {
    const [x, y] = queue.pop()!;
    const at = (y * size + x) * 4;
    if (x < 0 || y < 0 || x >= size || y >= size || seen.has(at)) continue;
    seen.add(at);
    if (Math.max(data[at], data[at + 1], data[at + 2]) > BACKDROP_MAX) continue;
    data[at + 3] = 0;
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
};

/** The picture with a line around it, `width` of its pixels wide */
const withEdge = (picture: HTMLCanvasElement, color: string, width: number) => {
  const edged = document.createElement('canvas');
  edged.width = picture.width + 2 * width;
  edged.height = picture.height + 2 * width;
  const context = edged.getContext('2d')!;
  for (let dx = -width; dx <= width; dx++) {
    for (let dy = -width; dy <= width; dy++) {
      if (Math.hypot(dx, dy) <= width) context.drawImage(picture, width + dx, width + dy);
    }
  }
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = color;
  context.fillRect(0, 0, edged.width, edged.height);
  context.globalCompositeOperation = 'source-over';
  context.drawImage(picture, width, width);
  return edged;
};

/** The icon without its black backdrop, cropped to the art and edged in the outline colour */
const cutIcon = (image: HTMLImageElement, { size, column, row }: TSheetCell) => {
  const art = document.createElement('canvas');
  art.width = art.height = size;
  const artContext = art.getContext('2d')!;
  artContext.drawImage(image, column * size, row * size, size, size, 0, 0, size, size);
  const pixels = artContext.getImageData(0, 0, size, size);
  clearBackdrop(pixels, size);
  artContext.putImageData(pixels, 0, 0);

  const solid = [...Array(size * size).keys()].filter((i) => pixels.data[i * 4 + 3]);
  const xs = solid.length ? solid.map((i) => i % size) : [0, size - 1];
  const ys = solid.length ? solid.map((i) => Math.floor(i / size)) : [0, size - 1];
  const left = Math.min(...xs);
  const top = Math.min(...ys);

  const cropped = document.createElement('canvas');
  cropped.width = Math.max(...xs) - left + 1;
  cropped.height = Math.max(...ys) - top + 1;
  cropped.getContext('2d')!.drawImage(art, -left, -top);
  return withEdge(cropped, OUTLINE, 1);
};

/** The cut out icon as an image address, for HTML */
export const cutIconUrl = (skin: string): Promise<string> => {
  const cell = sheetCellOf(skin);
  if (!cell) return Promise.reject(new Error(`no icon for ${skin}`));
  if (!iconUrls.has(skin)) {
    iconUrls.set(
      skin,
      loadImage(cell.file).then((image) => cutIcon(image, cell).toDataURL()),
    );
  }
  return iconUrls.get(skin)!;
};

const loadIcon = (skin: string, hasRim: boolean, cell: TSheetCell, PIXI: TPixi) => {
  const key = `${skin}|${hasRim}`;
  if (!icons.has(key)) {
    const loading = loadImage(cell.file).then((image) => {
      const cut = cutIcon(image, cell);
      const canvas = hasRim ? withEdge(cut, '#ffffff', RIM_WIDTH) : cut;
      const texture = PIXI.Texture.from(canvas);
      texture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST;
      return { texture, width: canvas.width, height: canvas.height };
    });
    icons.set(key, loading);
  }
  return icons.get(key)!;
};

/** Hands over a sprite of the icon, fitted to `size` with its rim; a sheet that fails to load gives none */
export const withSkinIcon = (
  skin: string,
  size: number,
  hasRim: boolean,
  iconHandler: (icon: FloaterText) => void,
) => {
  const PIXI = window.PIXI as unknown as TPixi | undefined;
  const cell = sheetCellOf(skin);
  if (!cell || !PIXI?.Texture?.from) return;
  loadIcon(skin, hasRim, cell, PIXI)
    .then(({ texture, width, height }) => {
      const sprite = new PIXI.Sprite(texture);
      const scale = size / Math.max(width, height);
      sprite.width = width * scale;
      sprite.height = height * scale;
      sprite.anchor?.set?.(0.5, 0.5);
      // a floater destroys its children's textures along with them, and this one is shared
      const { destroy } = sprite;
      sprite.destroy = () => destroy?.call(sprite);
      iconHandler(sprite);
    })
    .catch(() => undefined);
};
