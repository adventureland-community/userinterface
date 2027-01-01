/**
 * Combat floater tint + AL PIXI.Text style patch.
 * Tint table ported from Prism `textChrome.floatTextTint`.
 */

/** Floater life — long enough to read the whole fountain arc. */
export const FLOAT_TEXT_LIFE_MS = 2000;
/** Status / burn column — slower read than thrown numbers. */
export const FLOAT_STATUS_LIFE_MS = 2800;

/** AL `d_text` named colors → 0xRRGGBB (expanded for Prism SCT). */
export function floatTextTint(color: string | undefined): number {
  const named: Record<string, number> = {
    /** Neutral damage (mob hits, unknown attacker). */
    damage: 0xf4f4f4,
    /** Stock hit path passes `color: "red"` for damage. */
    red: 0xc80000,
    hp: 0x00aa00,
    green: 0x00aa00,
    mp: 0x317188,
    heal: 0x00aa00,
    /** Vampiric self-heal — red so it never reads as a priest heal. */
    lifesteal: 0xe0303a,
    "+gold": 0xffd700,
    gold: 0xffd700,
    stun: 0xff9601,
    crit: 0xd32d51,
    evade: 0x808b94,
    freeze: 0x53c1ff,
    burn: 0xff8a1f,
    poison: 0x149414,
    burst: 0x2a8a9a,
    reflect: 0x6d62a2,
    sugar: 0xd64770,
    sneak: 0x2d9b41,
    elixir: 0xe06a63,
    supershot: 0x9b172e,
    quickpunch: 0x41338b,
    mentalburst: 0x4c9ae0,
    white: 0xffffff,
  };
  if (!color) return 0x4c4c4c;
  if (named[color] !== undefined) return named[color]!;
  if (color.startsWith("#") && (color.length === 7 || color.length === 4)) {
    if (color.length === 4) {
      const r = color[1];
      const g = color[2];
      const b = color[3];
      const n = Number.parseInt(r + r + g + g + b + b, 16);
      return Number.isFinite(n) ? n : 0x4c4c4c;
    }
    const n = Number.parseInt(color.slice(1), 16);
    return Number.isFinite(n) ? n : 0x4c4c4c;
  }
  return 0x4c4c4c;
}

export function tintToCssHex(tint: number): string {
  const n = tint >>> 0;
  const hex = n.toString(16).padStart(6, "0");
  return "#" + hex;
}

/** Sans serif on every device. A list, as `document.fonts.check` says yes to fonts that are not there. */
const FONT_FAMILY = "Verdana, Roboto, Arial, sans-serif";

export type CombatTextStylePatch = {
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  /** Array = vertical gradient (PIXI.Text). */
  fill: string | string[];
  align: string;
  stroke: string;
  strokeThickness: number;
  dropShadow: boolean;
  dropShadowColor?: string;
  dropShadowDistance?: number;
  dropShadowBlur?: number;
  dropShadowAlpha?: number;
  lineJoin: string;
  fillGradientStops?: number[];
};

/** Mix a tint toward white (0…1) for the crit gradient highlight. */
function lightenTint(tint: number, amt: number): number {
  const ch = (shift: number) => {
    const c = (tint >> shift) & 0xff;
    return Math.round(c + (255 - c) * amt) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}

/** One dark outline for every text, in every theme. */
export const OUTLINE = "#16110d";
const OUTLINE_WIDTH = 3;

/** Darker fills are mixed toward white up to this, so they stand off the outline. */
const MIN_LUMA = 130;

/** Dark fills (mp, reflect, grey) mixed toward white until they stand off the outline. */
export function brighten(color: string): string {
  const rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const luma = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
  // Not a #rrggbb color gives NaN and stays as it is.
  if (!(luma < MIN_LUMA)) return color;
  return tintToCssHex(
    lightenTint(parseInt(color.slice(1), 16), (MIN_LUMA - luma) / (255 - luma)),
  );
}

/** Bold floater style for stock AL PIXI.Text (v4/v5 stroke API), drawn `quality` times its size. */
export function combatTextStylePatch(
  tint: number,
  fontSize = 14,
  quality = 1,
  crit = false,
): CombatTextStylePatch {
  const fill = brighten(tintToCssHex(tint));
  const base = {
    fontFamily: FONT_FAMILY,
    fontSize,
    fontWeight: "bold",
    fill,
    align: "center",
    stroke: OUTLINE,
    strokeThickness: OUTLINE_WIDTH * quality,
    lineJoin: "round",
    dropShadow: false,
  };
  if (!crit) return base;
  // Crit: light-top gradient fill.
  return {
    ...base,
    fill: [brighten(tintToCssHex(lightenTint(tint, 0.55))), fill],
    fillGradientStops: [0.15, 0.75],
  };
}
