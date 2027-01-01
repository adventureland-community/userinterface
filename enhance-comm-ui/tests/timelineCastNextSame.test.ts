/**
 * Cast bars clip at the next same-skill cast; arrows of one volley clip at the next volley.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLanes, fillCastNextSame } from "../src/ui/meter/views/timeline/timelineLanes";
import { blockCat, type TimelineBlock } from "../src/ui/meter/views/timeline/timelineModel";

const cast = (key: string, atSec: number): TimelineBlock => ({
  kind: "cast",
  domKey: `${key}:${atSec}`,
  key,
  label: key,
  atSec,
  durationSec: 0.8,
  source: "Ada",
  actorId: "p1",
});

describe("fillCastNextSame", () => {
  it("clips single casts at the next one", () => {
    const blocks = [cast("attack", 0), cast("attack", 0.8), cast("attack", 1.6)];
    fillCastNextSame(blocks);
    assert.deepEqual(
      blocks.map((b) => b.nextSameAtSec),
      [0.8, 1.6, undefined],
    );
  });

  it("clips every arrow of a 5shot volley at the next volley, not at its twin", () => {
    const blocks = [
      cast("5shot", 1),
      cast("5shot", 1.01),
      cast("5shot", 1.02),
      cast("5shot", 2),
      cast("5shot", 2.01),
    ];
    fillCastNextSame(blocks);
    assert.deepEqual(
      blocks.map((b) => b.nextSameAtSec),
      [2, 2, 2, undefined, undefined],
    );
  });
});

describe("cast sub-lanes", () => {
  it("keeps attack-share casts on the cast row and other skills on the skill row", () => {
    const g = globalThis as typeof globalThis & { window?: Record<string, unknown> };
    g.window = {
      G: {
        skills: {
          attack: {},
          "5shot": { share: "attack" },
          cleave: { cooldown: 1200 },
          taunt: { cooldown: 3000 },
        },
        conditions: {},
      },
    };
    try {
      const start = 1_000_000;
      const at = (source: string, ms: number) => ({ actorId: "p1", source, at: start + ms, attackMs: 700 });
      const lanes = buildLanes(
        [at("attack", 0), at("cleave", 100), at("5shot", 800), at("taunt", 900)],
        [],
        [],
        [],
        start,
        "cds",
        { p1: "Ada" },
        { p1: "warrior" },
        null,
        undefined,
        start + 2_000,
      );
      assert.deepEqual(lanes[0].cats, ["cast", "skill"]);
      assert.deepEqual(
        lanes[0].blocks.map((b) => `${b.key}:${blockCat(b)}`),
        ["attack:cast", "cleave:skill", "5shot:cast", "taunt:skill"],
      );
    } finally {
      delete g.window;
    }
  });
});

