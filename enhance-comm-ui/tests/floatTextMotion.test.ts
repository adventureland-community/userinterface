import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bumpFloaterBornAtOnMerge,
  floatAlpha,
  floatArcOffsetX,
  floatEaseInOutCubic,
  floatEaseInOutQuad,
  floatEaseOutCubic,
  floatEaseOutQuad,
  floatFountainOffset,
  floatJitterX,
  floatMotionProgress,
  floatPopScale,
  floatExitScale,
  FLOAT_APEX_T,
  FLOAT_CRIT_POP_MS,
  floatRiseOffset,
  FLOAT_ARC_TOP_MAX,
  FLOAT_ARC_TOP_MIN,
  FLOAT_ARC_X_MAX,
  FLOAT_ARC_X_MIN,
  FLOAT_CRIT_ARC_X_MAX,
  FLOAT_CRIT_ARC_X_MIN,
  FLOAT_FADE_START,
  FLOAT_POP_MS,
  FLOAT_POP_PEAK,
  FLOAT_RISE_WORLD,
  __resetFloatArcDirectionForTests,
  floatPackYOffset,
  magnitudeScaleFromText,
  nextFloatArcShape,
  nextFloatArcXDist,
  resolveFloatScale,
} from "../src/lib/floatTextMotion";

describe("floatEaseOutCubic", () => {
  it("starts at 0, ends at 1, and fronts the rise", () => {
    assert.equal(floatEaseOutCubic(0), 0);
    assert.equal(floatEaseOutCubic(1), 1);
    assert.ok(floatEaseOutCubic(0.5) > 0.5);
  });
});

describe("floatEaseInOutCubic", () => {
  it("starts at 0, ends at 1, and is symmetric around mid", () => {
    assert.equal(floatEaseInOutCubic(0), 0);
    assert.equal(floatEaseInOutCubic(1), 1);
    assert.ok(Math.abs(floatEaseInOutCubic(0.5) - 0.5) < 1e-9);
    assert.ok(floatEaseInOutCubic(0.25) < 0.25);
  });
});

describe("floatEaseInOutQuad", () => {
  it("is gentler than cubic at quarter life", () => {
    assert.equal(floatEaseInOutQuad(0), 0);
    assert.equal(floatEaseInOutQuad(1), 1);
    assert.ok(floatEaseInOutQuad(0.25) > floatEaseInOutCubic(0.25));
  });
});

describe("floatEaseOutQuad", () => {
  it("launches faster than ease-in-out, milder than cubic out", () => {
    assert.equal(floatEaseOutQuad(0), 0);
    assert.equal(floatEaseOutQuad(1), 1);
    assert.ok(floatEaseOutQuad(0.2) > floatEaseInOutQuad(0.2));
    assert.ok(floatEaseOutQuad(0.2) < floatEaseOutCubic(0.2));
  });
});

describe("floatAlpha", () => {
  it("holds full opacity until the fade window", () => {
    assert.equal(floatAlpha(0), 1);
    assert.equal(floatAlpha(FLOAT_FADE_START - 0.01), 1);
    assert.ok(floatAlpha(0.9) < 1);
    assert.equal(floatAlpha(1), 0);
    assert.equal(floatAlpha(1, 1), 1, "no fade-out");
  });
});

describe("floatPopScale", () => {
  it("peaks during the pop window then settles to 1", () => {
    assert.equal(floatPopScale(0), 1);
    assert.ok(floatPopScale(FLOAT_POP_MS * 0.2) > 1);
    assert.ok(floatPopScale(FLOAT_POP_MS * 0.2) <= FLOAT_POP_PEAK + 0.01);
    assert.equal(floatPopScale(FLOAT_POP_MS), 1);
    assert.equal(floatPopScale(FLOAT_POP_MS + 50), 1);
    assert.ok(floatPopScale(60, true) > floatPopScale(40), "crit pops bigger");
    assert.equal(floatPopScale(FLOAT_CRIT_POP_MS, true), 1);
    assert.equal(floatExitScale(0.5), 1);
    assert.ok(floatExitScale(1) < 1);
  });
});

describe("floatJitterX", () => {
  it("is stable per id and stays in range", () => {
    assert.equal(floatJitterX("float-1"), floatJitterX("float-1"));
    assert.notEqual(floatJitterX("float-1"), floatJitterX("float-2"));
    const j = floatJitterX("float-9");
    assert.ok(j >= -28 && j <= 28);
  });
});

describe("magnitudeScaleFromText", () => {
  it("scales vs average and ignores multiplier labels", () => {
    assert.equal(magnitudeScaleFromText("EVADE"), 1);
    assert.equal(magnitudeScaleFromText("2X"), 1);
    // Cold avg → neutral (no absolute dig tiers).
    assert.equal(magnitudeScaleFromText("-40000"), 1);
    assert.ok(magnitudeScaleFromText("-10", 1000) < 1);
    assert.equal(magnitudeScaleFromText("-1000", 1000), 1);
    assert.ok(magnitudeScaleFromText("-3000", 1000) > 1);
    assert.ok(
      magnitudeScaleFromText("-40000", 35000)! <=
        magnitudeScaleFromText("-40000", 10000)!,
    );
  });
});

describe("resolveFloatScale", () => {
  it("prefers explicit scale and infers crit emphasis", () => {
    assert.equal(resolveFloatScale({ scale: 2 }), 2);
    assert.equal(resolveFloatScale({ kind: "crit" }), 1.6);
    assert.equal(resolveFloatScale({ color: "crit" }), 1.55);
    assert.equal(resolveFloatScale({ color: "stun", text: "2X" }), 1.45);
    assert.equal(resolveFloatScale({ color: "damage" }), 1);
    assert.equal(resolveFloatScale({ status: true, text: "GRR.." }), 1.65);
    assert.equal(resolveFloatScale({ kind: "miss", text: "EVADE" }), 1.65);
  });

  it("multiplies importance by relative magnitude", () => {
    const avg = 1000;
    const small = resolveFloatScale({
      color: "damage",
      text: "-200",
      avg,
    });
    const big = resolveFloatScale({
      color: "damage",
      text: "-3000",
      avg,
    });
    assert.ok(big > small);
    assert.ok(
      resolveFloatScale({ scale: 1.65, text: "-3000", avg }) >
        resolveFloatScale({ scale: 1.65, text: "-1000", avg }),
    );
  });

  it("sizes burn ticks from intensity vs recent burn average", () => {
    const soft = resolveFloatScale({
      color: "burn",
      kind: "burn",
      magnitudeAmount: 200,
      avg: 800,
    });
    const hot = resolveFloatScale({
      color: "burn",
      kind: "burn",
      magnitudeAmount: 2400,
      avg: 800,
    });
    assert.ok(hot > soft);
    assert.ok(soft < resolveFloatScale({ color: "burn", kind: "burn" }));
  });
});

describe("floatRiseOffset", () => {
  it("eases up to the rise distance", () => {
    assert.equal(floatRiseOffset(0), 0);
    assert.equal(floatRiseOffset(1), FLOAT_RISE_WORLD);
    assert.ok(floatRiseOffset(0.5) > FLOAT_RISE_WORLD * 0.5);
  });
});

describe("floatArc", () => {
  it("alternates side, keeps solo short, and crits fan a little", () => {
    __resetFloatArcDirectionForTests();
    const a = nextFloatArcXDist({ crowd: 0 });
    const b = nextFloatArcXDist({ crowd: 0 });
    assert.ok(Math.abs(a) >= FLOAT_ARC_X_MIN && Math.abs(a) <= FLOAT_ARC_X_MAX);
    assert.ok(Math.abs(b) >= FLOAT_ARC_X_MIN && Math.abs(b) <= FLOAT_ARC_X_MAX);
    assert.ok(a * b < 0, "alternates left/right");
    const c = nextFloatArcXDist({ crit: true });
    const d = nextFloatArcXDist({ crit: true });
    assert.ok(Math.abs(c) >= FLOAT_CRIT_ARC_X_MIN);
    assert.ok(Math.abs(c) <= FLOAT_CRIT_ARC_X_MAX);
    assert.ok(Math.abs(d) >= FLOAT_CRIT_ARC_X_MIN);
    assert.ok(Math.abs(d) <= FLOAT_CRIT_ARC_X_MAX);
    assert.ok(c * d < 0, "crits alternate left/right");
  });

  it("widens only when other targets are nearby", () => {
    let maxSolo = 0;
    let maxDense = 0;
    for (let i = 0; i < 40; i++) {
      maxSolo = Math.max(maxSolo, Math.abs(nextFloatArcXDist({ crowd: 0 })));
      maxDense = Math.max(maxDense, Math.abs(nextFloatArcXDist({ crowd: 10 })));
    }
    assert.ok(maxSolo <= FLOAT_ARC_X_MAX, "solo stays short");
    assert.ok(maxDense > maxSolo, "packs throw farther");
  });

  it("eases lateral travel out to the arc distance", () => {
    assert.equal(floatArcOffsetX(0, 40), 0);
    assert.equal(floatArcOffsetX(1, 40), 40);
    assert.ok(floatArcOffsetX(0.5, 40) > 20);
  });

  it("thrown numbers hop to the apex early, then fall with gravity", () => {
    const shape = { arcTop: 30, arcBottom: -16 };
    const start = floatFountainOffset(0, 40, shape);
    const apex = floatFountainOffset(FLOAT_APEX_T, 40, shape);
    const end = floatFountainOffset(1, 40, shape);
    assert.equal(start.x, 0);
    assert.equal(start.rise, 0);
    assert.equal(end.x, 40);
    assert.equal(end.rise, -16);
    assert.ok(Math.abs(apex.rise - 30) < 1e-9, "peaks at arcTop early");
    assert.ok(floatFountainOffset(0.25, 40, shape).x > 10, "X has drag");
    // Gravity: the second half of the fall covers more ground than the first.
    const m1 = floatFountainOffset(FLOAT_APEX_T + (1 - FLOAT_APEX_T) / 2, 40, shape);
    assert.ok(apex.rise - m1.rise < m1.rise - end.rise, "fall accelerates");
  });

  it("varies fountain anchors and travels the full life", () => {
    const low = floatFountainOffset(FLOAT_APEX_T, 40, { arcTop: 14, arcBottom: -8 });
    const high = floatFountainOffset(FLOAT_APEX_T, 40, { arcTop: 36, arcBottom: -28 });
    assert.ok(high.rise > low.rise, "taller peak mid-flight");

    const a = nextFloatArcShape({ lane: "fountain" });
    const b = nextFloatArcShape({ lane: "critFan" });
    const v = nextFloatArcShape({ lane: "vertical" });
    const h = nextFloatArcShape({ lane: "heal" });
    assert.ok(a.arcTop >= FLOAT_ARC_TOP_MIN && a.arcTop <= FLOAT_ARC_TOP_MAX);
    assert.ok(a.arcBottom < 0);
    assert.ok(b.arcTop >= 20 && b.arcTop <= 36);
    assert.ok(b.arcBottom < 0 && b.arcBottom >= -14);
    assert.equal(nextFloatArcXDist({ lane: "vertical" }), 0);
    const healX = nextFloatArcXDist({ lane: "heal" });
    assert.ok(Math.abs(healX) >= 10 && Math.abs(healX) <= 18);
    assert.equal(v.arcBottom, 0);
    assert.equal(h.arcBottom, 0);
    assert.ok(h.arcTop < v.arcTop || h.arcTop <= 36);
    const critX = nextFloatArcXDist({ lane: "critFan" });
    assert.ok(Math.abs(critX) >= FLOAT_CRIT_ARC_X_MIN);
    assert.ok(Math.abs(critX) <= FLOAT_CRIT_ARC_X_MAX);
    const vert = floatFountainOffset(1, 0, { arcTop: 48, arcBottom: 0 });
    assert.equal(vert.x, 0);
    assert.equal(vert.rise, 48);

    assert.equal(floatMotionProgress(0), 0);
    assert.equal(floatMotionProgress(0.5), 0.5);
    assert.equal(floatMotionProgress(1), 1);
    assert.ok(floatMotionProgress(FLOAT_FADE_START) < 1);

    const life = 2000;
    assert.equal(bumpFloaterBornAtOnMerge(1000, 1200, life), 1000);
    const faded = bumpFloaterBornAtOnMerge(0, life * 0.9, life);
    assert.equal(faded, life * 0.9 - life * FLOAT_FADE_START);
  });
});

describe("floatPackYOffset", () => {
  it("centers pack rows so each target gets its own band", () => {
    assert.equal(floatPackYOffset(0, 1), 0);
    assert.equal(floatPackYOffset(0, 3), -12);
    assert.equal(floatPackYOffset(1, 3), 0);
    assert.equal(floatPackYOffset(2, 3), 12);
  });
});

describe("diagonal lane (blast / cleave totals)", () => {
  it("glides straight up-and-out and never falls back", () => {
    const shape = nextFloatArcShape({ lane: "diagonal" });
    assert.equal(shape.diagonal, true);
    let prev = floatFountainOffset(0, -30, shape);
    for (let t = 0.1; t <= 1.0001; t += 0.1) {
      const p = floatFountainOffset(t, -30, shape);
      assert.ok(p.rise >= prev.rise, "rise never drops");
      assert.ok(p.x <= prev.x, "x keeps heading the same way");
      prev = p;
    }
    assert.equal(Math.round(prev.rise), shape.arcTop);
    assert.equal(Math.round(prev.x), -30);
  });
});
