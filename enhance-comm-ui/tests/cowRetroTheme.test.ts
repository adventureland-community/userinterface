import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMBAT_TEXT_PREFS_CURRENT } from "../src/lib/combatTextSettings";
import {
  normalizeThemeFont,
  normalizeThemeId,
} from "../src/themes/const/theme";
import { formatLabel } from "../src/themes/cow-retro/combatText/helpers/floaterLabel";
import {
  createTextLayout,
  keepClear,
  type TLabel,
} from "../src/themes/cow-retro/combatText/helpers/textLayout";
import {
  brighten,
  themePrefs,
} from "../src/themes/cow-retro/combatText/helpers/themeStyle";

const label = (w: number, important = true): TLabel => ({
  key: {},
  x: 0,
  y: 0,
  w,
  h: 12,
  important,
});

function assertClear(
  labels: TLabel[],
  placed: Map<object, { x: number; y: number }>,
): void {
  const boxes = labels
    .filter(({ key }) => placed.has(key))
    .map((l) => ({ ...l, ...placed.get(l.key)! }));
  assert.equal(keepClear(boxes).length, boxes.length, "labels overlap");
}

describe("theme settings", () => {
  it("falls back to ECU for an unknown theme", () => {
    assert.equal(normalizeThemeId("cow-retro"), "cow-retro");
    assert.equal(normalizeThemeId("gone"), "ecu");
    assert.equal(normalizeThemeId(undefined), "ecu");
  });

  it("keeps a font name from breaking out of its CSS string", () => {
    assert.equal(normalizeThemeFont("  Inpin Hongmengti "), "Inpin Hongmengti");
    assert.equal(
      normalizeThemeFont('x"; } body { color: red'),
      "x  body  color: red",
    );
    assert.equal(normalizeThemeFont(null), "");
  });
});

describe("cow retro text layout", () => {
  it("spreads a pile of hits and keeps them apart while they rise", () => {
    const layout = createTextLayout();
    const labels = Array.from({ length: 10 }, () => label(40));
    const nameplate = { x: 0, y: 0, w: 50, h: 10 };
    assert.equal(layout(labels, [nameplate], 0).size, 10);
    for (let now = 0; now < 2000; now += 16) {
      if (now === 480) labels.push(label(40), label(40));
      assertClear(labels, layout(labels, [nameplate], now));
    }
    // A total that grows wider moves clear of its neighbours.
    labels[3].w = 90;
    let placed = new Map<object, { x: number; y: number }>();
    for (let now = 2000; now < 3000; now += 16)
      placed = layout(labels, [], now);
    assertClear(labels, placed);
  });

  it("leaves out a label without room instead of showing it late", () => {
    const layout = createTextLayout();
    const minor = label(40, false);
    const wall = { x: 0, y: 500, w: 1000, h: 1000 };
    assert.equal(layout([minor], [wall], 0).size, 0);
    assert.equal(layout([minor], [], 1000).size, 0);
  });
});

describe("cow retro wording", () => {
  it("groups digits and drops the last-hit suffix", () => {
    assert.equal(formatLabel({ raw: "-2911 (+457)" }, false), "-2,911");
  });

  it("puts targets before the total, crit packs marked", () => {
    const raw = "\u{1FA93}7\u{1F47E} -10,275";
    assert.equal(formatLabel({ raw, icon: "\u{1FA93}" }, true), "×7 -10,275");
    assert.equal(
      formatLabel({ raw, icon: "\u{1FA93}", critPack: true }, true),
      "×7 crit -10,275",
    );
    assert.equal(
      formatLabel({ raw: "\u{1F4A5}8\u{1F47E} -47,687" }, false),
      "\u{1F4A5} ×8 -47,687",
    );
  });

  it("adds the skill word and counts repeats", () => {
    assert.equal(
      formatLabel({ raw: "-3333", word: "STAB!" }, false),
      "-3,333 STAB!",
    );
    assert.equal(
      formatLabel({ raw: "REFLECT!", repeats: 2 }, false),
      "REFLECT! ×3",
    );
  });

  it("drops the emoji only when an icon replaces it", () => {
    const callout = { raw: "\u{1F441}\uFE0F CURSED", status: "cursed" };
    assert.equal(formatLabel(callout, true), "CURSED");
    assert.equal(formatLabel(callout, false), callout.raw);
  });
});

describe("cow retro style", () => {
  it("brightens only dark fills", () => {
    assert.equal(brighten("#ffffff"), "#ffffff");
    assert.equal(brighten("gold"), "gold");
    assert.notEqual(brighten("#317188"), "#317188");
  });

  it("uses its own defaults but keeps what the user changed", () => {
    assert.equal(themePrefs(COMBAT_TEXT_PREFS_CURRENT).critBackdropAlpha, 0);
    const mine = { ...COMBAT_TEXT_PREFS_CURRENT, alpha: 0.5 };
    assert.equal(themePrefs(mine).alpha, 0.5);
  });
});
