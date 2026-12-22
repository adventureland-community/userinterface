import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMBAT_TEXT_PREFS_CURRENT } from "../src/lib/combatTextSettings";
import { characterListKey } from "../src/host/commChrome/characterChips";
import { groupIdenticalEnemies } from "../src/ui/frames/Enemies";
import { listInstalledFonts } from "../src/themes/helpers/installedFonts";
import {
  normalizeThemeFont,
  normalizeThemeId,
} from "../src/themes/const/theme";
import { formatLabel } from "../src/host/combatText/floaterLabel";
import { THEMES } from "../src/themes";
import {
  DEFAULT_UNIT_FRAME_PORTRAITS,
  normalizeUnitFramePortraits,
} from "../src/lib/settings";
import { COOLTIP_CSS } from "../src/ui/chrome/cooltipCss";
import { fontSizeAt } from "../src/themes/cow-retro/nameplate";
import { weaponPose } from "../src/themes/cow-retro/helpers/weaponPose";
import { ringFrames } from "../src/ui/chrome/effectRing";
import { PROMOTED_HARD_CC_IDS } from "../src/lib/controlState";
import { PLATE_FACE_STYLES } from "../src/themes/cow-retro/components/PlateFace/styles";
import { isHumanoid } from "../src/themes/cow-retro/helpers/portraitHtml";
import {
  glowPixels,
  weaponGlow,
} from "../src/themes/cow-retro/helpers/weaponGlow";
import { nextBarSlide, SLIDE_MS } from "../src/themes/cow-retro/helpers/barSlide";
import {
  createTextLayout,
  keepClear,
  type TLabel,
} from "../src/lib/floatTextLayout";
import { themePrefs } from "../src/themes/cow-retro/combatText";
import { isHealHit, nextHealPluses } from "../src/themes/cow-retro/helpers/healPluses";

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

describe("cow retro bar slide", () => {
  const full = nextBarSlide(null, 1000, 1000, 0);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

  it("spans what a hit took and a heal gave", () => {
    assert.equal(full.from, full.ratio);
    const hit = nextBarSlide(full, 700, 1000, 100);
    assert.deepEqual([hit.from, hit.ratio], [1, 0.7]);
    const heal = nextBarSlide(hit, 900, 1000, 200);
    assert.deepEqual([heal.from, heal.ratio], [0.7, 0.9]);
    assert.equal(nextBarSlide(heal, 900, 1000, 300), heal);
  });

  it("adds a quick hit to what the last one still shows", () => {
    const hit = nextBarSlide(full, 800, 1000, 0);
    near(nextBarSlide(hit, 700, 1000, SLIDE_MS / 2).from, 0.9);
    near(nextBarSlide(hit, 700, 1000, SLIDE_MS).from, 0.8);
  });

  it("ignores regeneration ticks and a changed maximum", () => {
    const hit = nextBarSlide(full, 500, 1000, 0);
    near(nextBarSlide(hit, 502, 1000, SLIDE_MS / 2).from, 0.75);
    const tick = nextBarSlide(hit, 502, 1000, SLIDE_MS);
    assert.equal(tick.from, tick.ratio);
    const geared = nextBarSlide(full, 1000, 2000, 100);
    assert.equal(geared.from, geared.ratio);
  });
});

describe("cow retro name tags", () => {
  it("draws names for the size they have on screen", () => {
    assert.equal(fontSizeAt(8, 2), 32);
    assert.equal(fontSizeAt(8, 4), 64);
    assert.equal(fontSizeAt(8, 0.25), 8);
    assert.equal(fontSizeAt(8, 100), 256);
  });
});

describe("cow retro portraits", () => {
  it("have a look for every crowd control, as no badge names it", () => {
    const missing = PROMOTED_HARD_CC_IDS.filter(
      (id) =>
        // the portrait, and the bars beside it
        !PLATE_FACE_STYLES.includes(`.cow-plate-face.is-${id} .cow-portrait`) ||
        !PLATE_FACE_STYLES.includes(`.cow-plate-face.is-${id} ~ *`),
    );
    assert.deepEqual(missing, []);
  });

  it("shows the face of humanoid monsters, flagged by the game or not", () => {
    const scope = globalThis as any;
    const before = scope.window;
    scope.window = { G: { monsters: { franky: { humanoid: true }, goo: {} } } };
    try {
      assert.deepEqual(
        ["franky", "mummy", "goo", "gone"].map(isHumanoid),
        [true, true, false, false],
      );
    } finally {
      scope.window = before;
    }
  });
});

describe("cow retro weapon glow", () => {
  it("starts at +10 with the base grade counted in, and stops growing at +13", () => {
    assert.equal(weaponGlow(9, 0), undefined);
    assert.deepEqual(weaponGlow(10, 0), { distance: 11, strength: 7 });
    assert.deepEqual(weaponGlow(9, 1), { distance: 9.5, strength: 5.5 });
    assert.deepEqual(weaponGlow(13, 0), weaponGlow(15, 0));
  });

  it("burns a dull gold into yellow next to the weapon, and fades outwards", () => {
    const size = 21;
    const alpha = new Uint8ClampedArray(size * size);
    for (let y = 0; y < size; y++) alpha.fill(255, y * size, y * size + 5);
    const pixels = glowPixels(alpha, size, weaponGlow(13, 0)!, [157, 123, 27]);
    const at = (x: number) => [...pixels.slice((10 * size + x) * 4, (10 * size + x) * 4 + 4)];
    const [red, green, blue, solid] = at(5);
    assert.deepEqual([red, solid], [255, 255]);
    assert.ok(green > 200 && blue < 100, `not yellow: ${at(5)}`);
    assert.deepEqual(at(20).slice(0, 3), [157, 123, 27]);
    assert.ok(at(20)[3] < 255 && at(20)[3] < at(12)[3] + 1);
  });
});

describe("cow retro weapon poses", () => {
  it("show a second weapon from the front, and one from the side", () => {
    assert.equal(weaponPose({ wtype: "mace" }).isSideways, true);
    assert.equal(weaponPose({ wtype: "mace", isDual: true }).isSideways, undefined);
    assert.equal(weaponPose({}).isSideways, undefined);
  });

  it("tell apart staffs: the broom is ridden, a burning one held further out", () => {
    const staff = weaponPose({ wtype: "staff" });
    assert.equal(weaponPose({ name: "broom", wtype: "staff" }).isFlying, true);
    assert.notDeepEqual(weaponPose({ wtype: "staff", isBurning: true }), staff);
  });
});

describe("effect ring", () => {
  const left = (frame: Keyframe) => frame["--fx-left"];

  it("runs evenly to zero from what is left", () => {
    const frames = ringFrames(0.5, 5000, 10000);
    assert.deepEqual(frames.map(left), [0.5, 0]);
    assert.deepEqual(frames.map(({ offset }) => offset), [0, 1]);
  });

  it("refills quickly after a refresh, then meets the timer again", () => {
    const frames = ringFrames(0.2, 10000, 10000);
    assert.deepEqual(frames.map(left), [0.2, 0.98, 0]);
    assert.deepEqual(frames.map(({ offset }) => offset), [0, 0.02, 1]);
  });
});

describe("text layout", () => {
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
      "\u{1F4A5}×8 -47,687",
    );
  });

  it("counts repeats", () => {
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
  it("uses its own defaults but keeps what the user changed", () => {
    assert.equal(themePrefs(COMBAT_TEXT_PREFS_CURRENT).critBackdropAlpha, 0);
    assert.equal(themePrefs(COMBAT_TEXT_PREFS_CURRENT).motion, "seated");
    const fountain = { ...COMBAT_TEXT_PREFS_CURRENT, edited: ["motion"] };
    assert.equal(themePrefs(fountain).motion, "fountain");
    const mine = { ...COMBAT_TEXT_PREFS_CURRENT, alpha: 0.5 };
    assert.equal(themePrefs(mine).alpha, 0.5);
    // Set by hand to the very value ECU ships.
    const edited = { ...COMBAT_TEXT_PREFS_CURRENT, edited: ["alpha"] };
    assert.equal(themePrefs(edited).alpha, COMBAT_TEXT_PREFS_CURRENT.alpha);
  });
});

describe("cow retro plus signs", () => {
  it("come with a priest's or Cupid's heal, even at full HP, and with nothing else", () => {
    const at = 0;
    assert.equal(isHealHit({ at, source: "heal", heal: 900 }), true);
    assert.equal(isHealHit({ at, source: "partyheal", heal: 0 }), true);
    assert.equal(isHealHit({ at, source: "attack", heal: 300 }), true);
    assert.equal(isHealHit({ at, source: "attack", damage: 300, lifesteal: 40 }), false);
    assert.equal(isHealHit({ at, source: "selfheal", heal: 500 }), false);
    assert.equal(isHealHit({ at, source: "attack", heal: 0, miss: true }), false);
  });

  it("are two or three, and finish when another heal follows at once", () => {
    const first = nextHealPluses(null, 1000);
    assert.ok([2, 3].includes(first.pluses.length), `${first.pluses.length} pluses`);
    assert.ok(first.pluses.every(({ left }) => left > 0 && left < 100));
    assert.equal(nextHealPluses(first, 1500), first);
    assert.notEqual(nextHealPluses(first, 2000), first);
  });
});

describe("character strip", () => {
  const own = { name: "Brick", level: 70, server: "EU_I", online: 1000 };

  it("stays when only the time online changed", () => {
    const key = characterListKey("EU_I", [own]);
    assert.equal(characterListKey("EU_I", [{ ...own, online: 5000 }]), key);
    for (const change of [{ level: 71 }, { server: "US_I" }, { online: 0 }, { cx: { hat: "a" } }]) {
      assert.notEqual(characterListKey("EU_I", [{ ...own, ...change }]), key);
    }
  });
});

describe("enemy rows", () => {
  it("keeps mobs on different targets apart when rows name the target", () => {
    const mob = (id: string, target: string) =>
      ({ id, mtype: "goo", hp: 100, max_hp: 100, target }) as any;
    const mobs = [mob("1", "Brick"), mob("2", "Ember"), mob("3", "Brick")];
    assert.equal(groupIdenticalEnemies(mobs).length, 1);
    const byTarget = groupIdenticalEnemies(mobs, true);
    assert.deepEqual(byTarget.map((group) => group.members.length), [2, 1]);
  });
});

describe("font list", () => {
  it("names each family once, and only those the setting can hold", async () => {
    const host = globalThis as any;
    const before = host.window;
    const families = ["Impact", "Arial", "Impact", 'Odd"Name'];
    host.window = { queryLocalFonts: async () => families.map((family) => ({ family })) };
    try {
      assert.deepEqual(await listInstalledFonts(), ["Arial", "Impact"]);
    } finally {
      host.window = before;
    }
  });
});

describe("unit frame portraits & theme architecture", () => {
  it("defaults portraits on for player and target, off for party, enemies, and bosses", () => {
    assert.deepEqual(DEFAULT_UNIT_FRAME_PORTRAITS, {
      player: true,
      target: true,
      players: false,
      enemies: false,
      bosses: false,
    });
    assert.deepEqual(normalizeUnitFramePortraits(null), DEFAULT_UNIT_FRAME_PORTRAITS);
    assert.deepEqual(
      normalizeUnitFramePortraits({ player: false, bosses: true, players: "yes" }),
      { player: false, target: true, players: false, enemies: false, bosses: true },
    );
  });

  it("declares explicit layout capabilities and tokens on Cow Retro", () => {
    const cow = THEMES.find((t) => t.id === "cow-retro");
    assert.ok(cow?.layout);
    assert.equal(cow.layout.bossShowMp, true);
    assert.equal(cow.layout.bossMetaBelow, true);
    assert.equal(cow.layout.ownsLevelBadge, true);
    assert.ok(cow.tokens?.accent);
  });

  it("clips sprite-sheet icons inside cooltips even when meter CSS is not mounted", () => {
    assert.match(COOLTIP_CSS, /\.ecu-cooltip \.ecu-meter-icon-clip[\s\S]*overflow:\s*hidden/);
    assert.match(COOLTIP_CSS, /\.ecu-cooltip \.ecu-meter-icon-clip img/);
  });
});
