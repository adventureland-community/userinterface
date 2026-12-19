import { loadImage, sheetCellOf } from '../../combatText/helpers/skinIcon';

/** An item's icon in sprite pixels, and how many pixels the client's map draws each one with */
export const ICON_SIZE = 20;
export const MAP_SCALE = 2;
/** Room for the widest glow, 23. The client has 4 and cuts its glow off in a square */
export const GLOW_PADDING = 24;

export type TGlow = { distance: number; strength: number };

/** The client's `item_upgrade_glow`: from +10 on, rare bases a little earlier, stronger to +13 */
export const weaponGlow = (level: number, grade: number): TGlow | undefined => {
  if (level + grade < 10) return undefined;
  const above = Math.min(level, 13) - 10;
  return {
    distance: 8 + (above + [1, 1.5, 2, 2, 2][grade]) * 3,
    strength: 4 + (above + [1.5, 1.75, 2, 2, 2][grade]) * 2,
  };
};

/**
 * PIXI's GlowFilter (2.6, quality 0.1) on the alpha of a square image. It multiplies the colour by
 * the glow's strength, which goes over 1 near the shape: there a dull gold burns into bright yellow.
 */
export const glowPixels = (
  alpha: Uint8ClampedArray,
  size: number,
  { distance, strength }: TGlow,
  color: number[],
) => {
  // what each neighbour adds: the filter's samples lie between pixels, so each counts for four
  const weights = new Map<string, number>();
  const add = (x: number, y: number, weight: number) =>
    weights.set(`${x},${y}`, (weights.get(`${x},${y}`) ?? 0) + weight);
  let total = 0;
  for (let angle = 0; angle <= Math.PI * 2; angle += 10 / distance) {
    for (let reach = 1; reach <= distance; reach++) {
      const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      const [left, top] = [Math.floor(x), Math.floor(y)];
      const [dx, dy] = [x - left, y - top];
      const weight = distance - reach;
      add(left, top, weight * (1 - dx) * (1 - dy));
      add(left + 1, top, weight * dx * (1 - dy));
      add(left, top + 1, weight * (1 - dx) * dy);
      add(left + 1, top + 1, weight * dx * dy);
      total += weight * 255;
    }
  }
  const neighbours = [...weights].map(([key, weight]) => [...key.split(',').map(Number), weight]);

  // from each solid pixel outwards: most of the image is empty
  const hits = new Float32Array(size * size);
  alpha.forEach((solid, i) => {
    if (!solid) return;
    for (const [dx, dy, weight] of neighbours) {
      const x = (i % size) - dx;
      const y = Math.floor(i / size) - dy;
      if (x >= 0 && y >= 0 && x < size && y < size) hits[y * size + x] += solid * weight;
    }
  });

  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const glow = (hits[i] / total) * strength;
    // over 1 the glow is solid, and what is left goes into its colour
    const boost = Math.max(1, glow);
    for (let channel = 0; channel < 3; channel++) pixels[i * 4 + channel] = color[channel] * boost;
    pixels[i * 4 + 3] = glow * 255;
  }
  return pixels;
};

const drawGlow = async (skin: string, itemScale: number, glow: TGlow, accent: string) => {
  const cell = sheetCellOf(skin);
  if (!cell) throw new Error(`no icon for ${skin}`);
  const image = await loadImage(cell.file);
  const iconSize = Math.round(ICON_SIZE * MAP_SCALE * itemScale);
  const size = iconSize + 2 * GLOW_PADDING;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  context.drawImage(
    image,
    cell.column * cell.size,
    cell.row * cell.size,
    cell.size,
    cell.size,
    GLOW_PADDING,
    GLOW_PADDING,
    iconSize,
    iconSize,
  );
  const { data } = context.getImageData(0, 0, size, size);
  const alpha = data.filter((_, i) => i % 4 === 3);
  const color = [1, 3, 5].map((start) => parseInt(accent.slice(start, start + 2), 16));
  const result = context.createImageData(size, size);
  result.data.set(glowPixels(alpha, size, glow, color));
  context.putImageData(result, 0, 0);
  return canvas.toDataURL();
};

const glowUrls = new Map<string, Promise<string>>();

/** The glow alone, to lie under the icon; rejects when the icon's sheet does not load */
export const glowUrl = (skin: string, itemScale: number, glow: TGlow, accent: string) => {
  const key = [skin, itemScale, glow.distance, glow.strength, accent].join();
  if (!glowUrls.has(key)) glowUrls.set(key, drawGlow(skin, itemScale, glow, accent));
  return glowUrls.get(key)!;
};
