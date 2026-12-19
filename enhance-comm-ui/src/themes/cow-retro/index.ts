import type { TTheme } from '../types';

import { combatText } from './combatText';
import { cutIconUrl } from './combatText/helpers/skinIcon';
import { CharacterHud } from './components/CharacterHud';
import { UnitVitals } from './components/UnitVitals';
import { nameplate } from './nameplate';
import { STYLES } from './styles';

/** caracAL's live map look: slanted HUD bars, and combat text that keeps to free spots */
export const cowRetro: TTheme = {
  id: 'cow-retro',
  label: 'Cow Retro',
  help: 'Slanted glowing bars with portraits, a squad-style character strip, and combat text that never overlaps.',
  styles: STYLES,
  UnitVitals,
  CharacterHud,
  cutIconUrl,
  combatText,
  nameplate,
};
