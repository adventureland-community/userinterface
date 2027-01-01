import type { CombatTextPrefs } from '../../../lib/combatTextSettings';

// the module's scales run from illegible to shouting
export const MIN_SCALE = 0.9;
export const MAX_SCALE = 1.5;
export const MAX_CALLOUT_SCALE = 1.1;

export const THEME_PREFS: Partial<CombatTextPrefs> = {
  // each number on a spot of its own, as on caracAL
  motion: 'seated',
  alpha: 1,
  // the longest the module allows: fewer, larger totals
  mergeWindowMs: 500,
  // a freeze on a whole raid filled the screen with one word
  mergeCallouts: true,
  // the faint "2X" behind crits reads as a second number
  critBackdropAlpha: 0,
};
