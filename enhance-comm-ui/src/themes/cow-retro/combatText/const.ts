import type { CombatTextPrefs } from '../../../lib/combatTextSettings';

/** One dark outline for every text */
export const OUTLINE = '#16110d';
export const OUTLINE_WIDTH = 3;

/** Darker fills are mixed toward white up to this, so they stand off the outline */
export const MIN_LUMA = 130;

// the module's scales run from illegible to shouting
export const MIN_SCALE = 0.9;
export const MAX_SCALE = 1.5;
export const MAX_CALLOUT_SCALE = 1.1;

/** Times the font size */
export const ICON_SIZE = 1.2;
export const ICON_GAP = 0.2;

/** A callout repeated within this counts up the one on screen; later, that one has risen clear */
export const REPEAT_MS = 1500;

export const THEME_PREFS: Partial<CombatTextPrefs> = {
  // each number on a spot of its own, as on caracAL
  motion: 'seated',
  alpha: 1,
  // the longest the module allows: fewer, larger totals
  mergeWindowMs: 500,
  // the faint "2X" behind crits reads as a second number
  critBackdropAlpha: 0,
};

export const LIFESTEAL_EMOJI = '\u{1F9DB}';

/** Conditions with a generic icon that one skill stands for */
export const CONDITION_SKILL: Record<string, string> = {
  tangled: 'entangle',
  fingered: '4fingers',
};
