import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  combatTextStylePatch,
  floatTextTint,
  tintToCssHex,
} from "../src/lib/floatTextStyle";

describe("floatTextTint", () => {
  it("maps AL named colors and hex", () => {
    assert.equal(floatTextTint("damage"), 0xf4f4f4);
    assert.equal(floatTextTint("red"), 0xc80000);
    assert.equal(floatTextTint("heal"), 0x00aa00);
    assert.equal(floatTextTint("crit"), 0xd32d51);
    assert.equal(floatTextTint("freeze"), 0x53c1ff);
    assert.equal(floatTextTint("#112233"), 0x112233);
    assert.equal(floatTextTint(undefined), 0x4c4c4c);
  });
});

describe("tintToCssHex", () => {
  it("formats 0xRRGGBB", () => {
    assert.equal(tintToCssHex(0xc80000), "#c80000");
    assert.equal(tintToCssHex(0x4c4c4c), "#4c4c4c");
  });
});

describe("combatTextStylePatch", () => {
  it("builds a bold stroked style for the tint", () => {
    const style = combatTextStylePatch(0xc80000, 28);
    assert.equal(style.fill, "#c80000");
    assert.equal(style.fontSize, 28);
    assert.equal(style.fontWeight, "bold");
    assert.equal(style.strokeThickness, 3);
    assert.equal(style.dropShadow, true);
    assert.equal(style.lineJoin, "round");
    // Border is a deeper shade of the fill, not flat black.
    assert.equal(style.stroke, "#320000");
  });

  it("gives crits a sharper, thicker border and gradient fill", () => {
    const style = combatTextStylePatch(0xd32d51, 28, true);
    assert.equal(style.lineJoin, "miter");
    assert.ok(style.strokeThickness > 3);
    assert.ok(Array.isArray(style.fill));
  });
});
