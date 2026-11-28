/**
 * Combat floater tint + AL PIXI.Text style patch.
 * Tint table ported from Prism `textChrome.floatTextTint`.
 */

import { detectViewportProfile } from "./viewport";

/** Floater life — long enough to read the whole fountain arc. */
export const FLOAT_TEXT_LIFE_MS = 2000;

/** AL `d_text` named colors → 0xRRGGBB (expanded for Prism SCT). */
export function floatTextTint(color: string | undefined): number {
  const named: Record<string, number> = {
    damage: 0xc80000,
    /** Stock hit path passes `color: "red"` for damage. */
    red: 0xc80000,
    hp: 0x00aa00,
    green: 0x00aa00,
    mp: 0x317188,
    heal: 0x00aa00,
    "+gold": 0xffd700,
    gold: 0xffd700,
    stun: 0xff9601,
    crit: 0xd32d51,
    evade: 0x808b94,
    freeze: 0x53c1ff,
    burn: 0xfd9644,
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

/**
 * Prefer IBM Plex Mono (Prism SCT face) when the browser has it;
 * otherwise fall back to the nameplate mono / pixel face.
 */
export function resolveCombatTextFontFamily(): string {
  const faces = [
    "IBM Plex Mono",
    "Consolas",
    "Menlo",
    "Monaco",
    "Courier New",
    "monospace",
  ];
  const fonts =
    typeof document !== "undefined"
      ? (document as Document & { fonts?: { check?: (f: string) => boolean } })
          .fonts
      : undefined;
  if (fonts && typeof fonts.check === "function") {
    for (let i = 0; i < faces.length; i++) {
      const face = faces[i];
      try {
        if (fonts.check('14px "' + face + '"') || fonts.check("14px " + face)) {
          return face;
        }
      } catch {
        /* ignore */
      }
    }
  }
  const profile =
    typeof window !== "undefined" ? detectViewportProfile() : "desktop";
  if (profile === "phone") {
    if (typeof window !== "undefined") {
      const sz = (window as Window & { SZ?: { font?: string } }).SZ;
      if (sz && typeof sz.font === "string" && sz.font.trim()) return sz.font;
    }
    return "pixel";
  }
  return faces[1] || "Consolas";
}

export type CombatTextStylePatch = {
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fill: string;
  align: string;
  stroke: string;
  strokeThickness: number;
  dropShadow: boolean;
  dropShadowColor: string;
  dropShadowDistance: number;
  dropShadowBlur: number;
  dropShadowAlpha: number;
  dropShadowAngle: number;
};

/** Bold floater style for stock AL PIXI.Text (v4/v5 stroke API). */
export function combatTextStylePatch(
  tint: number,
  fontSize = 14,
): CombatTextStylePatch {
  return {
    fontFamily: resolveCombatTextFontFamily(),
    fontSize,
    fontWeight: "bold",
    fill: tintToCssHex(tint),
    align: "center",
    stroke: "#0a0f18",
    strokeThickness: 3,
    dropShadow: true,
    dropShadowColor: "#0a0f18",
    dropShadowDistance: 1,
    dropShadowBlur: 0,
    dropShadowAlpha: 0.9,
    dropShadowAngle: Math.PI / 2,
  };
}
