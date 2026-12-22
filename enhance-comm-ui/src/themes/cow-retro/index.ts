import { cutIconUrl } from '../../host/combatText/skinIcon';
import type { TTheme } from '../types';

import { combatText } from './combatText';
import { ACTION_ICONS } from './const/actionIcons';
import { CharacterDoll } from './components/CharacterDoll';
import { CharacterHud } from './components/CharacterHud';
import { PaperdollBars } from './components/PaperdollBars';
import { PaperdollTitle } from './components/PaperdollTitle';
import { VersusTitle } from './components/VersusTitle';
import { UnitVitals } from './components/UnitVitals';
import { EFFECT_FADE_MS } from './const/styles';
import { faceHtml } from './helpers/faceHtml';
import { nameplate } from './nameplate';
import { STYLES } from './styles';

/** caracAL's live map look: slanted HUD bars, and calmer combat text */
export const cowRetro: TTheme = {
  id: 'cow-retro',
  label: 'Cow Retro',
  help: 'Slanted glowing bars with portraits, a squad-style character strip, and combat text where no numbers overlap.',
  tokens: {
    bg: '#101216',
    panel: 'rgba(18, 20, 26, 0.94)',
    surface: '#1b1f27',
    border: '#000000',
    text: '#f4f4f4',
    muted: '#a4adbc',
    accent: '#f5c542',
    radius: '12px',
    radiusSm: '8px',
  },
  layout: {
    rosterChipWidth: 168,
    rosterChipWidthWithPortrait: 210,
    rosterMaxCols: 3,
    effectIconPitch: 35,
    ownsLevelBadge: true,
    ownsControlBadges: true,
    ownsFrameTint: true,
    bossShowMp: true,
    bossMetaBelow: true,
    bossStackPadding: '2px 4px 4px',
    enemiesGroupByTarget: true,
    effectRing: true,
  },
  styles: STYLES,
  UnitVitals,
  PaperdollTitle,
  PaperdollBars,
  PaperdollFigure: CharacterDoll,
  PaperdollVersus: VersusTitle,
  CharacterHud,
  effectExitMs: EFFECT_FADE_MS,
  hideBossTarget: true,
  actionIcons: ACTION_ICONS,
  faceHtml,
  cutIconUrl,
  combatText,
  nameplate,
};
