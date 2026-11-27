/**
 * Pure SCT motion helpers (NameplateSCT / modern damage-number juice).
 * Ported from Prism `packages/renderer/src/floatTextMotion.ts`.
 * Renderer applies these on top of AL `d_text` intent.
 */

export const FLOAT_RISE_WORLD = 36;
/** Soft gap when stacking floaters on the same target (AL `shift_d_texts`). */
export const FLOAT_STACK_GAP_WORLD = 12;
/** Cluster radius for stack detection (world units). */
export const FLOAT_STACK_RADIUS_WORLD = 18;
export const FLOAT_JITTER_RANGE = 12;
export const FLOAT_POP_MS = 140;
export const FLOAT_POP_PEAK = 1.28;
/** Hold full opacity until this life fraction, then fade. */
export const FLOAT_FADE_START = 0.65;

/** Cubic ease-out for rise (reads heavier than linear). */
export function floatEaseOutCubic(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return 1 - (1 - u) ** 3;
}

/** Two-stage alpha: readable longer, then a clean exit. */
export function floatAlpha(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  if (u < FLOAT_FADE_START) return 1;
  return Math.max(0, 1 - (u - FLOAT_FADE_START) / (1 - FLOAT_FADE_START));
}

/** Spawn scale punch → settle to 1 over FLOAT_POP_MS. */
export function floatPopScale(ageMs: number): number {
  if (ageMs <= 0) return 1;
  if (ageMs >= FLOAT_POP_MS) return 1;
  const p = ageMs / FLOAT_POP_MS;
  if (p < 0.35) return 1 + (FLOAT_POP_PEAK - 1) * (p / 0.35);
  return FLOAT_POP_PEAK - (FLOAT_POP_PEAK - 1) * ((p - 0.35) / 0.65);
}

/** Stable horizontal scatter from floater id (−range…+range). */
export function floatJitterX(id: string, range = FLOAT_JITTER_RANGE): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const span = range * 2 + 1;
  return ((h >>> 0) % span) - range;
}

/**
 * Bigger hits read bigger (D3 / Destiny-style magnitude tiers).
 * Skips multiplier labels (`2X`) and non-numeric crumbs (`EVADE`).
 */
export function magnitudeScaleFromText(text: string | undefined): number {
  if (!text) return 1;
  const trimmed = text.trim();
  if (/^\d+(\.\d+)?X$/i.test(trimmed)) return 1;
  const m = trimmed.match(/(\d+(?:\.\d+)?)/);
  if (!m) return 1;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return 1;
  if (n < 25) return 0.92;
  if (n < 80) return 1;
  if (n < 200) return 1.12;
  if (n < 500) return 1.28;
  if (n < 1500) return 1.45;
  return 1.6;
}

/**
 * Crit / importance × magnitude. Explicit `scale` is the importance base;
 * magnitude still soft-scales numeric amounts so huge hits read huge.
 */
export function resolveFloatScale(input: {
  scale?: number;
  kind?: string;
  color?: string;
  text?: string;
}): number {
  let importance = 1;
  if (typeof input.scale === "number" && input.scale > 0) {
    importance = input.scale;
  } else if (input.kind === "crit") {
    importance = 1.6;
  } else if (input.color === "crit") {
    importance = 1.55;
  } else if (input.color === "stun" && input.text && /X$/i.test(input.text)) {
    importance = 1.45;
  } else if (input.color === "stun") {
    importance = 1.35;
  } else if (input.color === "burst" || input.color === "poison") {
    importance = 1.25;
  }
  return importance * magnitudeScaleFromText(input.text);
}

export function floatRiseOffset(t: number, riseWorld = FLOAT_RISE_WORLD): number {
  return floatEaseOutCubic(t) * riseWorld;
}

/**
 * NameplateSCT fountain X travel (defaults: ability/auto → fountain,
 * crit/miss → verticalUp with no lateral arc).
 * We keep the sideways sweep while rising; no fountain Y fall-back (AL top-down).
 */
export const FLOAT_ARC_X_MIN = 22;
export const FLOAT_ARC_X_MAX = 48;

/** NameplateSCT-style alternating left/right for fountain spawns. */
let arcDirection: 1 | -1 = 1;

/** Test / harness reset. */
export function __resetFloatArcDirectionForTests(): void {
  arcDirection = 1;
}

/**
 * Next fountain arc X distance (signed). Crits return 0 (verticalUp).
 * Non-crits flip `arcDirection` like NameplateSCT's `arcDirection = arcDirection * -1`.
 */
export function nextFloatArcXDist(opts?: { crit?: boolean }): number {
  if (opts?.crit) return 0;
  const sign = arcDirection;
  arcDirection = arcDirection === 1 ? -1 : 1;
  const span = FLOAT_ARC_X_MAX - FLOAT_ARC_X_MIN + 1;
  const dist =
    FLOAT_ARC_X_MIN + Math.floor(Math.random() * span);
  return sign * dist;
}

/** Ease-out lateral offset for life fraction `t` (0→1). */
export function floatArcOffsetX(t: number, arcXDist: number): number {
  return floatEaseOutCubic(t) * arcXDist;
}

/**
 * When a new floater lands near existing ones, lift the older stack (AL-ish).
 * Mutates `stackLift` on each nearby entry.
 */
export function applyFloatStackLift(
  entries: Iterable<{ followX: number; followY: number; stackLift: number }>,
  newX: number,
  newY: number,
  gap = FLOAT_STACK_GAP_WORLD,
  radius = FLOAT_STACK_RADIUS_WORLD,
): void {
  const r2 = radius * radius;
  for (const live of entries) {
    const dx = live.followX - newX;
    const dy = live.followY - live.stackLift - newY;
    if (dx * dx + dy * dy <= r2) live.stackLift += gap;
  }
}
