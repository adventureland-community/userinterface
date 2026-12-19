import { getSettings } from '../../../lib/settings';

/** The user's theme font, or the game's own */
export const pixiFont = () => {
  const { themeFont } = getSettings();
  return themeFont ? `${themeFont}, pixel` : 'pixel';
};
