import type { TTheme } from '../types';

import { combatText } from './combatText';
import { cutIconUrl } from './combatText/helpers/skinIcon';
import { CharacterDoll } from './components/CharacterDoll';
import { CharacterHud } from './components/CharacterHud';
import { PaperdollTitle } from './components/PaperdollTitle';
import { UnitVitals } from './components/UnitVitals';
import { nameplate } from './nameplate';
import { STYLES } from './styles';

/** caracAL's live map look: slanted HUD bars, and combat text with game icons */
export const cowRetro: TTheme = {
  id: 'cow-retro',
  label: 'Cow Retro',
  help: 'Slanted glowing bars with portraits, a squad-style character strip, and combat text with game icons.',
  styles: STYLES,
  UnitVitals,
  PaperdollTitle,
  PaperdollFigure: CharacterDoll,
  CharacterHud,
  cutIconUrl,
  combatText,
  nameplate,
};
