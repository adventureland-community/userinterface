import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COMBAT_TEXT_PREFS_CURRENT,
  COMBAT_TEXT_PREFS_QUIET_FARM,
  isCombatTextSmallHit,
  magnitudeScaleFromAvg,
  normalizeCombatTextPrefs,
  pushCombatTextAvg,
} from "../src/lib/combatTextSettings";

describe("normalizeCombatTextPrefs", () => {
  it("returns current defaults for junk", () => {
    assert.deepEqual(
      normalizeCombatTextPrefs(null),
      COMBAT_TEXT_PREFS_CURRENT,
    );
    assert.deepEqual(
      normalizeCombatTextPrefs("nope"),
      COMBAT_TEXT_PREFS_CURRENT,
    );
  });

  it("defaults blast mode to compact and keeps explicit", () => {
    assert.equal(normalizeCombatTextPrefs({}).blastMode, "compact");
    assert.equal(normalizeCombatTextPrefs({ blastMode: "junk" }).blastMode, "compact");
    assert.equal(normalizeCombatTextPrefs({ blastMode: "explicit" }).blastMode, "explicit");
  });

  it("clamps and keeps quiet-farm shape", () => {
    const n = normalizeCombatTextPrefs({
      ...COMBAT_TEXT_PREFS_QUIET_FARM,
      baseSize: 99,
      alpha: 0.01,
      mergeWindowMs: 10,
    });
    assert.equal(n.baseSize, 28);
    assert.equal(n.alpha, 0.2);
    assert.equal(n.mergeWindowMs, 80);
    assert.equal(n.offTargetEnabled, false);
    assert.equal(n.clumpMerge, false);
    assert.ok(!("smallHitsMode" in n));
  });

  it("ships AoE fountain defaults with clump merge off", () => {
    assert.ok(COMBAT_TEXT_PREFS_CURRENT.baseSize < 14);
    assert.equal(COMBAT_TEXT_PREFS_CURRENT.offTargetEnabled, false);
    assert.equal(COMBAT_TEXT_PREFS_CURRENT.clumpMerge, false);
    assert.equal(COMBAT_TEXT_PREFS_CURRENT.showMp, true);
  });

  it("treats missing clumpMerge as off (opt-in)", () => {
    const n = normalizeCombatTextPrefs({ baseSize: 10 });
    assert.equal(n.clumpMerge, false);
    assert.equal(normalizeCombatTextPrefs({ clumpMerge: true }).clumpMerge, true);
  });

  it("drops legacy smallHitsMode and keeps scale", () => {
    const n = normalizeCombatTextPrefs({
      smallHitsMode: "off",
      smallHitsScale: 0.5,
    });
    assert.equal(n.smallHitsScale, 0.5);
    assert.ok(!("smallHitsMode" in n));
  });
});

describe("small-hit average helpers", () => {
  it("tracks running average and detects small hits", () => {
    let s = pushCombatTextAvg({ avg: 0, n: 0, atMs: 0 }, 1000, 1000);
    s = pushCombatTextAvg(s, 1000, 1100);
    assert.equal(s.avg, 1000);
    assert.equal(isCombatTextSmallHit(400, s.avg, false), true);
    assert.equal(isCombatTextSmallHit(600, s.avg, false), false);
  });

  it("sizes hits relative to the target average", () => {
    assert.equal(magnitudeScaleFromAvg(40000, 0), 1);
    assert.equal(magnitudeScaleFromAvg(40000, 40000), 1);
    assert.ok(magnitudeScaleFromAvg(8000, 40000) < 1);
    assert.ok(magnitudeScaleFromAvg(120000, 40000) > 1);
    assert.equal(
      magnitudeScaleFromAvg(400, 400),
      magnitudeScaleFromAvg(40000, 40000),
    );
  });
});
