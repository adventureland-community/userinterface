/**
 * "Own spot" motion: every floater gets a free spot near its hit and rises there slowly,
 * so none covers another, a name or a label under the feet.
 */

import { createTextLayout, keepClear, type TBox, type TLabel } from "../lib/floatTextLayout";
import type { FloaterText } from "./combatText";

/** Unscaled; `shift` is how far the glyphs sit right of the middle. */
export type FloaterSize = { width: number; height: number; shift: number };

/** A label that stays under the feet of the entity at (x, y) */
export type FootLabel = { text: FloaterText; x: number; y: number; burn: number };

const layout = createTextLayout();

/** Hides foot labels under a bigger burn; returns the space the others take. */
export function clearFootLabels(labels: FootLabel[]): TBox[] {
  const boxes = labels.map(({ text, x, y, burn }) => {
    const scale = text.scale?.x ?? 1;
    const { width = 0, height = 0 } = text.getLocalBounds?.() ?? {};
    return { text, burn, x, y: y + text.y + height * scale, w: width * scale, h: height * scale };
  });
  const kept = keepClear(boxes.sort((a, b) => b.burn - a.burn));
  boxes.forEach((box) => (box.text.visible = kept.includes(box)));
  return kept;
}

/** Positions every floater, once per frame; one without room is hidden. */
export function seatFloaters(
  floaters: FloaterText[],
  obstacles: TBox[],
  now: number,
  sizeOf: (text: FloaterText) => FloaterSize,
): void {
  const labels: TLabel[] = [];
  const shifts = new Map<FloaterText, number>();
  for (const text of floaters) {
    const meta = text.__ecuCombat;
    if (!meta || text.alpha <= 0) continue;
    const { width, height, shift } = sizeOf(text);
    const scale = meta.baseScale * meta.qualityScale;
    shifts.set(text, shift);
    const column = !/\d/.test(meta.raw ?? "");
    labels.push({
      key: text,
      x: meta.followX,
      y: meta.followY,
      w: width * scale,
      h: height * scale,
      column,
      important: column || !!meta.mine || meta.blastCount != null || meta.color === "heal",
    });
  }

  const placed = layout(labels, obstacles, now);
  for (const text of floaters) {
    const at = placed.get(text);
    text.visible = !!at;
    if (!at) continue;
    text.x = at.x + shifts.get(text)! * (text.scale?.x ?? 1);
    text.y = at.y;
  }
}
