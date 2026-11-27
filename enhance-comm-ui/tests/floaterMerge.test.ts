import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatCritFloater,
  formatMergedFloater,
  isCritMultiplierLabel,
  parseMergeableFloater,
} from "../src/lib/floaterMerge";

describe("parseMergeableFloater", () => {
  it("accepts pure signed amounts only", () => {
    assert.deepEqual(parseMergeableFloater("-38"), { amount: -38 });
    assert.deepEqual(parseMergeableFloater("+40"), { amount: 40 });
    assert.deepEqual(parseMergeableFloater("12"), { amount: 12 });
    assert.equal(parseMergeableFloater("-288 2X"), null);
    assert.equal(parseMergeableFloater("-180 (+38)"), null);
    assert.equal(parseMergeableFloater("EVADE"), null);
    assert.equal(parseMergeableFloater("2X"), null);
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
