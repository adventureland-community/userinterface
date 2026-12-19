import type { TCombatTextTheme } from '../../types';

import { MAX_CALLOUT_SCALE, MAX_SCALE, MIN_SCALE, REPEAT_MS } from './const';
import { dressFloater, dressOf } from './helpers/dressFloater';
import { debuffSkin, formatLabel, isCallout, skinsOf } from './helpers/floaterLabel';
import { themePrefs, themeStyle } from './helpers/themeStyle';

const clampScale: TCombatTextTheme['clampScale'] = (scale, message) =>
  Math.max(MIN_SCALE, Math.min(isCallout(message) ? MAX_CALLOUT_SCALE : MAX_SCALE, scale));

const debuffRowOf: TCombatTextTheme['debuffRowOf'] = (debuffs, emoji) => ({
  raw: emoji.filter((_, index) => !debuffSkin(debuffs[index])).join(''),
  skins: debuffs.flatMap((debuff) => debuffSkin(debuff) ?? []),
});

/** Combat text as on caracAL's live map: one dark outline and game icons */
export const combatText: TCombatTextTheme = {
  themePrefs,
  themeStyle,
  clampScale,
  labelOf: (meta) => formatLabel(meta, skinsOf(meta).length > 0),
  dressFloater,
  sizeOf: dressOf,
  debuffRowOf,
  repeatMs: REPEAT_MS,
};
