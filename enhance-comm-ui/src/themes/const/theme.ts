/** Kept apart from the registry, so settings can read the ids without loading any theme */
export const THEME_IDS = ['ecu', 'cow-retro'] as const;

export type TThemeId = (typeof THEME_IDS)[number];

/** Close to Inpin Hongmengti, and part of Windows and macOS; elsewhere the game's font steps in */
export const DEFAULT_THEME_FONT = 'Arial Black';
/** the page's own web font */
export const GAME_FONT = 'pixel';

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
