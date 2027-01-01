import { getSettings } from '../../lib/settings';
import { DEFAULT_THEME_FONT } from '../const/theme';

/** The user's font, or the themes' own */
export const themeFont = () => getSettings().themeFont || DEFAULT_THEME_FONT;
