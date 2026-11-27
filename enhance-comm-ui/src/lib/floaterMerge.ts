/** Merge rapid same-target numeric floaters within this window (ms). */
export const FLOATER_MERGE_WINDOW_MS = 200;

/**
 * Pure signed/unsigned integer only (`-12`, `+40`, `12`).
 * Crit crumbs (`-288 2X`, `EVADE`) are not mergeable — they stay discrete.
 */
export function parseMergeableFloater(
  text: string,
): { amount: number } | null {
  const m = text.trim().match(/^([+-]?)(\d+)$/);
  if (!m) return null;
  const sign = m[1] === "-" ? -1 : 1;
  const n = Number(m[2]);
  if (!Number.isFinite(n)) return null;
  return { amount: sign * n };
}

/**
 * `-total (+lastTick)` / `+total (+lastTick)`.
 * Single-hit totals omit the parenthetical.
 */
export function formatMergedFloater(total: number, last: number): string {
  const sign = total < 0 || (total === 0 && last < 0) ? "-" : "+";
  const absTotal = Math.abs(Math.round(total));
  const absLast = Math.abs(Math.round(last));
  if (absLast === absTotal) return `${sign}${absTotal}`;
  return `${sign}${absTotal} (+${absLast})`;
}

/** AL-style combined crit crumb (one floater instead of dig + `2X`). */
export function formatCritFloater(damage: number, critLabel: string): string {
  return `-${Math.round(Math.abs(damage))} ${critLabel}`;
}

/** Stock AL crit multiplier crumbs (`2X`, `2.25X`, …). */
export function isCritMultiplierLabel(text: string | undefined): boolean {
  if (!text) return false;
  return /^\d+(\.\d+)?X$/i.test(text.trim());
}

/**
 * Pair window for AL's separate crit label then damage `d_text` calls
 * (same `draw_trigger`, usually &lt;1ms apart).
 */
export const CRIT_PAIR_WINDOW_MS = 120;
