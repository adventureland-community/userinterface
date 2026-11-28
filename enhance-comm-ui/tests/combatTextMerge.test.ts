import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CRIT_PAIR_WINDOW_MS,
  FLOATER_MERGE_WINDOW_MS,
  formatCritFloater,
  formatMergedFloater,
  isCritMultiplierLabel,
  parseMergeableFloater,
} from "../src/lib/floaterMerge";

/**
 * Mirrors ECU spawn pairing/merge rules without PIXI — same windows Prism uses.
 */
function simulateEntityCrumbs(
  calls: Array<{ text: string; color: string; atMs: number }>,
): string[] {
  type Live = {
    text: string;
    color: string;
    bornAt: number;
    mergeAmount?: number;
  };
  const live: Live[] = [];
  let pending:
    | { label: string; atMs: number }
    | null = null;

  for (let i = 0; i < calls.length; i++) {
    const call = calls[i]!;
    if (isCritMultiplierLabel(call.text) && call.color === "crit") {
      pending = { label: call.text, atMs: call.atMs };
      continue;
    }
    const parsed = parseMergeableFloater(call.text);
    if (
      parsed &&
      parsed.amount < 0 &&
      pending &&
      call.atMs - pending.atMs <= CRIT_PAIR_WINDOW_MS
    ) {
      live.push({
        text: formatCritFloater(parsed.amount, pending.label),
        color: "crit",
        bornAt: call.atMs,
      });
      pending = null;
      continue;
    }
    if (parsed) {
      let merged = false;
      for (let j = live.length - 1; j >= 0; j -= 1) {
        const cur = live[j]!;
        if (cur.color !== call.color) continue;
        if (typeof cur.mergeAmount !== "number") continue;
        const age = call.atMs - cur.bornAt;
        if (age < 0 || age > FLOATER_MERGE_WINDOW_MS) continue;
        cur.mergeAmount += parsed.amount;
        cur.text = formatMergedFloater(cur.mergeAmount, parsed.amount);
        // Keep bornAt — rewinding snaps the fountain back to spawn.
        merged = true;
        break;
      }
      if (merged) continue;
      live.push({
        text: call.text,
        color: call.color,
        bornAt: call.atMs,
        mergeAmount: parsed.amount,
      });
      continue;
    }
    live.push({ text: call.text, color: call.color, bornAt: call.atMs });
  }
  if (pending) {
    live.push({ text: pending.label, color: "crit", bornAt: pending.atMs });
  }
  return live.map((f) => f.text);
}

describe("combat text merge/crit pairing (Prism parity)", () => {
  it("merges rapid same-target damage into -total (+last)", () => {
    assert.deepEqual(
      simulateEntityCrumbs([
        { text: "-142", color: "damage", atMs: 0 },
        { text: "-38", color: "damage", atMs: 80 },
        { text: "-41", color: "damage", atMs: 160 },
      ]),
      ["-221 (+41)"],
    );
  });

  it("pairs AL crit label then damage into one crumb", () => {
    assert.deepEqual(
      simulateEntityCrumbs([
        { text: "2X", color: "crit", atMs: 0 },
        { text: "-288", color: "damage", atMs: 1 },
      ]),
      ["-288 2X"],
    );
  });

  it("does not merge crit crumb with later plain damage", () => {
    const texts = simulateEntityCrumbs([
      { text: "2X", color: "crit", atMs: 0 },
      { text: "-288", color: "damage", atMs: 1 },
      { text: "-10", color: "damage", atMs: 50 },
    ]);
    assert.deepEqual(texts.sort(), ["-10", "-288 2X"].sort());
  });

  it("keeps heals separate from damage", () => {
    assert.deepEqual(
      simulateEntityCrumbs([
        { text: "-40", color: "damage", atMs: 0 },
        { text: "+100", color: "heal", atMs: 10 },
      ]),
      ["-40", "+100"],
    );
  });
});
