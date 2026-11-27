import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyFloatStackLift,
  floatAlpha,
  floatArcOffsetX,
  floatEaseOutCubic,
  floatJitterX,
  floatPopScale,
  floatRiseOffset,
  FLOAT_FADE_START,
  FLOAT_POP_MS,
  FLOAT_POP_PEAK,
  FLOAT_RISE_WORLD,
  __resetFloatArcDirectionForTests,
  magnitudeScaleFromText,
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

describe("floatAlpha", () => {
  it("holds full opacity until the fade window", () => {
    assert.equal(floatAlpha(0), 1);
    assert.equal(floatAlpha(FLOAT_FADE_START - 0.01), 1);
    assert.ok(floatAlpha(0.9) < 1);
    assert.equal(floatAlpha(1), 0);
  });
});

describe("floatPopScale", () => {
  it("peaks during the pop window then settles to 1", () => {
    assert.equal(floatPopScale(0), 1);
    assert.ok(floatPopScale(FLOAT_POP_MS * 0.2) > 1);
    assert.ok(floatPopScale(FLOAT_POP_MS * 0.2) <= FLOAT_POP_PEAK + 0.01);
    assert.equal(floatPopScale(FLOAT_POP_MS), 1);
    assert.equal(floatPopScale(FLOAT_POP_MS + 50), 1);
  });
});

describe("floatJitterX", () => {
  it("is stable per id and stays in range", () => {
    assert.equal(floatJitterX("float-1"), floatJitterX("float-1"));
    assert.notEqual(floatJitterX("float-1"), floatJitterX("float-2"));
    const j = floatJitterX("float-9");
    assert.ok(j >= -12 && j <= 12);
  });
});

describe("magnitudeScaleFromText", () => {
  it("tiers numeric hits and ignores multiplier labels", () => {
    assert.equal(magnitudeScaleFromText("EVADE"), 1);
    assert.equal(magnitudeScaleFromText("2X"), 1);
    assert.ok(magnitudeScaleFromText("-10")! < 1);
    assert.equal(magnitudeScaleFromText("-50"), 1);
    assert.ok(magnitudeScaleFromText("-142")! > 1);
    assert.ok(magnitudeScaleFromText("-288")! > magnitudeScaleFromText("-142")!);
    assert.ok(magnitudeScaleFromText("+2000")! >= 1.45);
  });
});

describe("resolveFloatScale", () => {
  it("prefers explicit scale and infers crit emphasis", () => {
    assert.equal(resolveFloatScale({ scale: 2 }), 2);
    assert.equal(resolveFloatScale({ kind: "crit" }), 1.6);
    assert.equal(resolveFloatScale({ color: "crit" }), 1.55);
    assert.equal(resolveFloatScale({ color: "stun", text: "2X" }), 1.45);
    assert.equal(resolveFloatScale({ color: "damage" }), 1);
  });

  it("multiplies importance by magnitude for numeric hits", () => {
    const small = resolveFloatScale({ color: "damage", text: "-10" });
    const big = resolveFloatScale({ color: "damage", text: "-400" });
    assert.ok(big > small);
    assert.ok(
      resolveFloatScale({ scale: 1.65, text: "-288" }) >
        resolveFloatScale({ scale: 1.65 }),
    );
  });
});

describe("floatRiseOffset", () => {
  it("eases up to the rise distance", () => {
    assert.equal(floatRiseOffset(0), 0);
    assert.equal(floatRiseOffset(1), FLOAT_RISE_WORLD);
    assert.ok(floatRiseOffset(0.5) > FLOAT_RISE_WORLD * 0.5);
  });
});

describe("applyFloatStackLift", () => {
  it("lifts nearby floaters and leaves distant ones alone", () => {
    const near = { followX: 10, followY: 20, stackLift: 0 };
    const far = { followX: 200, followY: 20, stackLift: 0 };
    applyFloatStackLift([near, far], 10, 20);
    assert.ok(near.stackLift > 0);
    assert.equal(far.stackLift, 0);
  });
});

describe("floatArc", () => {
  it("alternates fountain direction and keeps crits vertical", () => {
    __resetFloatArcDirectionForTests();
    const a = nextFloatArcXDist();
    const b = nextFloatArcXDist();
    assert.ok(Math.abs(a) >= 22);
    assert.ok(Math.abs(b) >= 22);
    assert.ok(a * b < 0, "NameplateSCT flips left/right each fountain");
    assert.equal(nextFloatArcXDist({ crit: true }), 0);
  });

  it("eases lateral travel out to the arc distance", () => {
    assert.equal(floatArcOffsetX(0, 40), 0);
    assert.equal(floatArcOffsetX(1, 40), 40);
    assert.ok(floatArcOffsetX(0.5, 40) > 20);
  });
});
