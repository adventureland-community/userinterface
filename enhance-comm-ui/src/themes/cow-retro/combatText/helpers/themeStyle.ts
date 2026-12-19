import {
  COMBAT_TEXT_PREFS_CURRENT,
  type CombatTextPrefs,
} from '../../../../lib/combatTextSettings';
import { tintToCssHex, type CombatTextStylePatch } from '../../../../lib/floatTextStyle';
import { pixiFont } from '../../helpers/pixiFont';
import { MIN_LUMA, OUTLINE, OUTLINE_WIDTH, THEME_PREFS } from '../const';

/** Dark fills (mp, reflect, grey) mixed toward white until they stand off the outline */
export const brighten = (color: string) => {
  const rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const luma = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
  // not a #rrggbb color gives NaN and stays as it is
  if (!(luma < MIN_LUMA)) return color;
  const mix = (MIN_LUMA - luma) / (255 - luma);
  const [red, green, blue] = rgb.map((value) => Math.round(value + (255 - value) * mix));
  return tintToCssHex((red << 16) | (green << 8) | blue);
};

export const themeStyle = (style: CombatTextStylePatch, quality: number): CombatTextStylePatch => ({
  ...style,
  fontFamily: pixiFont(),
  fill: Array.isArray(style.fill) ? style.fill.map(brighten) : brighten(style.fill),
  stroke: OUTLINE,
  strokeThickness: OUTLINE_WIDTH * quality,
  lineJoin: 'round',
  dropShadow: false,
});

/** A pref the user never set takes the theme's default */
export const themePrefs = (prefs: CombatTextPrefs): CombatTextPrefs => {
  const untouched = Object.entries(THEME_PREFS).filter(
    ([key]) => prefs[key] === COMBAT_TEXT_PREFS_CURRENT[key] && !prefs.edited.includes(key),
  );
  return { ...prefs, ...Object.fromEntries(untouched) };
};
