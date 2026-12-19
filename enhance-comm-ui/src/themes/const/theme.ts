/** Kept apart from the registry, so settings can read the ids without loading any theme */
export const THEME_IDS = ['ecu', 'cow-retro'] as const;

export type TThemeId = (typeof THEME_IDS)[number];

const MAX_FONT_LENGTH = 64;

export const normalizeThemeId = (value: unknown): TThemeId =>
  THEME_IDS.includes(value as TThemeId) ? (value as TThemeId) : 'ecu';

/** One font family name; whatever could break out of a CSS string is dropped */
export const normalizeThemeFont = (value: unknown): string =>
  typeof value === 'string'
    ? value
        .replace(/["'\\;,{}<>()\n\r]/g, '')
        .trim()
        .slice(0, MAX_FONT_LENGTH)
    : '';
