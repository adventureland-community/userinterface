import { COMBAT_TEXT_PREFS_CURRENT, type CombatTextPrefs } from '../../../lib/combatTextSettings';
import { isCallout } from '../../combatText/helpers/floaterLabel';
import type { TCombatTextTheme } from '../../types';
import { pixiFont } from '../helpers/pixiFont';

import { MAX_CALLOUT_SCALE, MAX_SCALE, MIN_SCALE, THEME_PREFS } from './const';

/** A pref the user never set takes the theme's default */
export const themePrefs = (prefs: CombatTextPrefs): CombatTextPrefs => {
  const untouched = Object.entries(THEME_PREFS).filter(
    ([key]) => prefs[key] === COMBAT_TEXT_PREFS_CURRENT[key] && !prefs.edited.includes(key),
  );
  return { ...prefs, ...Object.fromEntries(untouched) };
};

/** Calmer than ECU's: numbers of similar size, each on its own spot, as on caracAL's live map */
export const combatText: TCombatTextTheme = {
  themePrefs,
  fontFamily: pixiFont,
  clampScale: (scale, message) =>
    Math.max(MIN_SCALE, Math.min(isCallout(message) ? MAX_CALLOUT_SCALE : MAX_SCALE, scale)),
};
