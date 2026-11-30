import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatBlastFloater,
  formatBurnFloater,
  formatCritFloater,
  formatMergedFloater,
  isAggroCombatLabel,
  isCritMultiplierLabel,
  isMissCombatLabel,
  isShoutCombatLabel,
  isStatusCombatColor,
  parseMergeableFloater,
  resolveFloaterMotionLane,
  sameFloaterMergeLane,
} from "../src/lib/floaterMerge";

describe("parseMergeableFloater", () => {
  it("extracts totals from plain, merged, and crit-combined crumbs", () => {
    assert.deepEqual(parseMergeableFloater("-38"), { amount: -38 });
    assert.deepEqual(parseMergeableFloater("+40"), { amount: 40 });
    assert.deepEqual(parseMergeableFloater("12"), { amount: 12 });
    assert.deepEqual(parseMergeableFloater("-288 2X"), { amount: -288 });
    assert.deepEqual(parseMergeableFloater("-1948 11.52X"), { amount: -1948 });
    assert.deepEqual(parseMergeableFloater("-180 (+38)"), { amount: -180 });
    assert.equal(parseMergeableFloater("EVADE"), null);
    assert.equal(parseMergeableFloater("2X"), null);
  });
});

describe("sameFloaterMergeLane", () => {
  it("lets damage and crit share a lane", () => {
    assert.equal(sameFloaterMergeLane("damage", "crit"), true);
    assert.equal(sameFloaterMergeLane("crit", "red"), true);
    assert.equal(sameFloaterMergeLane("damage", "heal"), false);
    assert.equal(sameFloaterMergeLane("heal", "mp"), false);
  });
});

describe("formatMergedFloater", () => {
  it("shows total and last tick magnitude", () => {
    assert.equal(formatMergedFloater(-38, -38), "-38");
    assert.equal(formatMergedFloater(-180, -38), "-180 (+38)");
    assert.equal(formatMergedFloater(55, 15), "+55 (+15)");
  });
});

describe("formatCritFloater", () => {
  it("combines dig and multiplier", () => {
    assert.equal(formatCritFloater(288, "2X"), "-288 2X");
  });
});

describe("isCritMultiplierLabel", () => {
  it("matches AL crit crumbs", () => {
    assert.equal(isCritMultiplierLabel("2X"), true);
    assert.equal(isCritMultiplierLabel("2.25X"), true);
    assert.equal(isCritMultiplierLabel("-288"), false);
    assert.equal(isCritMultiplierLabel("EVADE"), false);
  });
});

describe("isAggroCombatLabel", () => {
  it("matches AL aggro / disengage floaters", () => {
    assert.equal(isAggroCombatLabel("GRR.."), true);
    assert.equal(isAggroCombatLabel("GRRRR.."), true);
    assert.equal(isAggroCombatLabel("FFT.."), true);
    assert.equal(isAggroCombatLabel("FRENZY!"), true);
    assert.equal(isAggroCombatLabel("Yawns.."), true);
    assert.equal(isAggroCombatLabel("Huh?!"), true);
    assert.equal(isAggroCombatLabel("EEP.."), true);
    assert.equal(isAggroCombatLabel("-288"), false);
    assert.equal(isAggroCombatLabel("EVADE"), false);
  });
});

describe("miss / shout / status lanes", () => {
  it("classifies NameplateSCT-style lanes for AL crumbs", () => {
    assert.equal(isMissCombatLabel("EVADE"), true);
    assert.equal(isMissCombatLabel("RESIST!"), true);
    assert.equal(isShoutCombatLabel("OMG!"), true);
    assert.equal(isShoutCombatLabel("REFLECT!"), true);
    assert.equal(isStatusCombatColor("stun"), true);
    assert.equal(isStatusCombatColor("burn"), false);
    assert.equal(isStatusCombatColor("damage"), false);
    assert.equal(
      resolveFloaterMotionLane({ color: "burn", text: "-120" }),
      "vertical",
    );

    assert.equal(resolveFloaterMotionLane({ text: "EVADE" }), "vertical");
    assert.equal(
      resolveFloaterMotionLane({ color: "crit", text: "2.25X" }),
      "vertical",
    );
    assert.equal(formatBurnFloater(-85, 1200.4), "85 / 1,200");
    assert.equal(resolveFloaterMotionLane({ text: "GRR.." }), "vertical");
    assert.equal(resolveFloaterMotionLane({ kind: "blast", color: "#3e6eed" }), "fountain");
    assert.equal(formatBlastFloater(-48210.4, 12), "-48,210 12\u{1F47E}");
    assert.equal(resolveFloaterMotionLane({ color: "stun" }), "vertical");
    assert.equal(resolveFloaterMotionLane({ color: "heal", text: "+40" }), "fountain");
    assert.equal(resolveFloaterMotionLane({ color: "mp", text: "+12" }), "heal");
    assert.equal(
      resolveFloaterMotionLane({ color: "crit", text: "-288 2X" }),
      "critFan",
    );
    assert.equal(
      resolveFloaterMotionLane({ color: "crit", text: "RESIST!" }),
      "vertical",
    );
    assert.equal(
      resolveFloaterMotionLane({ color: "damage", text: "-40" }),
      "fountain",
    );
  });
});
