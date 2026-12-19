import { getSettings } from '../lib/settings';

import type { TThemeId } from './const/theme';
import { cowRetro } from './cow-retro';
import type { TTheme } from './types';

const THEME_BY_ID: Record<TThemeId, TTheme> = {
  ecu: { id: 'ecu', label: 'ECU', help: 'The original look.' },
  'cow-retro': cowRetro,
};

export const THEMES = Object.values(THEME_BY_ID);

export const activeTheme = () => THEME_BY_ID[getSettings().theme];
