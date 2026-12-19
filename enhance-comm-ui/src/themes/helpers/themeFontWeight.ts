import { getSettings } from '../../lib/settings';

const SAMPLE = 'Hamburg';
const SAMPLE_SIZE = 64;
// share of its box the sample fills: plain fonts reach 0.26, heavy ones start at 0.39
const HEAVY_INK = 0.33;

const weights = new Map<string, 'normal' | 'bold'>();

/** How much of its own box a font's normal weight covers */
const inkOf = (font: string) => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return 0;
  const cssFont = `normal ${SAMPLE_SIZE}px "${font}", pixel, sans-serif`;
  context.font = cssFont;
  const width = Math.ceil(context.measureText(SAMPLE).width);
  const height = SAMPLE_SIZE * 2;
  canvas.width = width;
  canvas.height = height;
  // resizing a canvas resets it
  context.font = cssFont;
  context.textBaseline = 'middle';
  context.fillText(SAMPLE, 0, SAMPLE_SIZE);

  const { data } = context.getImageData(0, 0, width, height);
  const inked: number[] = [];
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] > 127) inked.push(Math.floor(i / width));
  }
  // rows come in order, so the first and the last bound the glyphs
  const rows = inked.length ? inked[inked.length - 1] - inked[0] + 1 : 1;
  return inked.length / (width * rows);
};

/** Bold for the game's font and other light ones; a font that is heavy by design is left alone */
export const themeFontWeight = () => {
  const { themeFont } = getSettings();
  if (!themeFont) return 'bold';
  if (!weights.has(themeFont)) {
    weights.set(themeFont, inkOf(themeFont) < HEAVY_INK ? 'bold' : 'normal');
  }
  return weights.get(themeFont)!;
};
