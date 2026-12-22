import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMBAT_TEXT_PREFS_CURRENT } from "../src/lib/combatTextSettings";
import { OUTLINE } from "../src/lib/floatTextStyle";
import { dressFloater } from "../src/host/combatText/dressFloater";
import { patchSettings } from "../src/lib/settings";
import { __resetCombatTextForTests, installCombatText } from "../src/host/combatText";

class FakeText {
  children: FakeText[] = [];
  parent: FakeText | null = null;
  texture = { width: 40, height: 12 };
  scale = { x: 1, y: 1, set: (x: number, y: number) => Object.assign(this.scale, { x, y }) };
  anchor = { set: () => {} };
  __ecuCombat?: any;
  constructor(
    public text = "",
    public style: any = {},
  ) {}
  addChild(child: FakeText) {
    child.parent = this;
    this.children.push(child);
  }
  removeChild(child: FakeText) {
    this.children.splice(this.children.indexOf(child), 1);
    child.parent = null;
  }
  destroy() {}
  updateText() {}
}

/** Hits go through the socket first, then the client draws them, as in the game. */
function withFight(run: (fight: ReturnType<typeof fightOf>) => void): void {
  const host = globalThis as any;
  const before = host.window;
  host.window = {
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  };
  const fight = fightOf(host.window);
  installCombatText();
  try {
    run(fight);
  } finally {
    __resetCombatTextForTests();
    if (before === undefined) delete host.window;
    else host.window = before;
  }
}

function fightOf(win: any) {
  const handlers: ((data: unknown) => void)[] = [];
  const map = new FakeText();
  const entity = (id: string, x: number) =>
    Object.assign(new FakeText(), { id, type: "monster", real_x: x, real_y: 0, aheight: 20 });
  const entities: Record<string, any> = {
    Archer: { id: "Archer", type: "character", ctype: "ranger", real_x: 0, real_y: 0 },
    Stabber: { id: "Stabber", type: "character", ctype: "rogue", real_x: 0, real_y: 0 },
  };
  for (let i = 0; i < 5; i++) entities["mob" + i] = entity("mob" + i, 200 * i);
  Object.assign(win, {
    entities,
    map,
    PIXI: { Text: FakeText },
    socket: { on: (_event: string, fn: any) => handlers.push(fn), off: () => {} },
    d_text: () => {},
    step_d_texts: () => {},
    G: {
      skills: {
        attack: { name: "Attack" },
        cleave: { name: "Cleave" },
        "5shot": { name: "5-Shot", multi: true },
        quickstab: { name: "Quick Stab" },
      },
      projectiles: { quickstab: { hit_text: ["STAB!", "#41338B"] } },
    },
  });
  const draw = (message: string, id: string, args: unknown = { color: "red" }) =>
    win.d_text(message, entities[id], args);
  return {
    draw,
    hit: (hit: { id: string; damage: number; [field: string]: unknown }) =>
      handlers.forEach((fn) => fn(hit)),
    /** What is up: the tag over each number, and its running total */
    shown: () =>
      map.children
        .filter((text) => text.__ecuCombat)
        .map(({ __ecuCombat: meta }) => [meta.tag?.label, meta.mergeAmount, meta.blastCount]),
    /** The names drawn over the numbers */
    names: () => map.children.flatMap(({ children }) => children.map(({ text }) => text)),
    texts: () => map.children.map(({ text }) => text),
  };
}

/** As PIXI leaves a destroyed text: without a transform or a texture, so touching it throws. */
function destroyWithChildren(node: FakeText): void {
  node.children.forEach(destroyWithChildren);
  const gone = () => {
    throw new Error("destroyed");
  };
  Object.defineProperty(node, "scale", { get: gone });
  Object.assign(node, { _destroyed: true, destroy: gone });
}

describe("burn under the feet", () => {
  it("goes on for the others when a burning, stunned mob dies", () => {
    withFight(({ hit, draw }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT, motion: "seated" } });
      const win = (globalThis as any).window;
      const { mob0, mob1 } = win.entities;
      win.G.conditions = { stunned: { name: "Stunned", debuff: true, ui: true } };
      const frames: ((now: number) => void)[] = [];
      win.requestAnimationFrame = (fn: (now: number) => void) => frames.push(fn);
      const step = () => frames.splice(0).forEach((fn) => fn(0));
      for (const mob of [mob0, mob1]) {
        mob.s = { burned: { intensity: 50 }, stunned: { ms: 9000 } };
        hit({ id: mob.id, hid: "Archer", damage: 10, source: "burn" });
        draw("-10", mob.id);
      }
      step();
      assert.equal(mob0.children.length, 2, "no burn and debuff label to destroy");
      destroyWithChildren(mob0);
      step();
      const total = mob1.children.find(({ text }: FakeText) => text === "10");
      total.texture.width = 200;
      step();
      const flame = total.children.at(-1);
      assert.ok(flame.x < -100, `flame at ${flame.x}, over the number`);
    });
  });
});

describe("debuff callouts", () => {
  const calloutsWith = (debuffs: Record<string, boolean>) => {
    let callouts: string[] = [];
    withFight(({ draw, texts }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT, debuffs } });
      const win = (globalThis as any).window;
      const { mob0 } = win.entities;
      const frames: ((now: number) => void)[] = [];
      win.requestAnimationFrame = (fn: (now: number) => void) => frames.push(fn);
      win.G.conditions = {
        penalty_cd: { name: "Penalty Cooldown", debuff: true },
        stunned: { name: "Stunned", debuff: true, ui: true },
      };
      mob0.s = { penalty_cd: { ms: 3000 }, stunned: { ms: 3000 } };
      draw("-10", "mob0");
      frames.splice(0).forEach((fn) => fn(0));
      callouts = texts().filter((text) => !/\d/.test(text));
      const icons = mob0.children.flatMap(({ text }: FakeText) => [...text]);
      assert.equal(icons.length, callouts.length, "as many icons under the feet as names");
    });
    return callouts.map((text) => text.slice(text.indexOf(" ") + 1));
  };

  it("leave out what the client hides, until told otherwise", () => {
    assert.deepEqual(calloutsWith({}), ["STUNNED"]);
    assert.deepEqual(calloutsWith({ penalty_cd: true, stunned: false }), ["PENALTY COOLDOWN"]);
  });
});

describe("game icons of combat text", () => {
  it("sit beside the number as it is once their sheet has loaded", async () => {
    const host = globalThis as any;
    const before = { window: host.window, document: host.document, Image: host.Image };
    const images: { onload?: () => void }[] = [];
    const context = {
      drawImage() {},
      fillRect() {},
      putImageData() {},
      getImageData: () => ({ data: new Uint8ClampedArray(4 * 4 * 4).fill(255) }),
    };
    class Sprite extends FakeText {
      width = 0;
      height = 0;
    }
    host.Image = class {
      constructor() {
        images.push(this);
      }
    };
    host.document = { createElement: () => ({ getContext: () => context }) };
    host.window = {
      G: {
        positions: { test_icon: ["test_pack", 0, 0] },
        imagesets: { test_pack: { file: "/test.png", size: 4, columns: 1, rows: 1 } },
      },
      PIXI: {
        Sprite,
        Texture: { from: () => ({ baseTexture: {} }) },
        SCALE_MODES: {},
      },
    };
    try {
      const number: any = new FakeText("-1", { fontSize: 10 });
      new FakeText().addChild(number);
      dressFloater(number, { skins: ["test_icon"] } as any);
      number.texture = { width: 200, height: 12 };
      dressFloater(number, { skins: ["test_icon"] } as any);
      images[0].onload!();
      await new Promise((done) => setImmediate(done));
      const [icon] = number.children;
      const gap = -100 - (icon.x + icon.width / 2);
      assert.ok(Math.abs(gap) <= 1, `${gap} between the icon and the number`);
    } finally {
      Object.assign(host, before);
    }
  });
});

describe("combat text of skills", () => {
  it("names a cleave's total, and leaves a crowd's plain hits unnamed", () => {
    withFight(({ hit, draw, shown }) => {
      const ids = ["mob0", "mob1", "mob2"];
      for (const id of ids) hit({ id, hid: "Archer", damage: 10, source: "cleave", aoe: true });
      for (const id of ids) draw("-10", id);
      hit({ id: "mob3", hid: "Archer", damage: 7, source: "attack", pid: "a" });
      draw("-7", "mob3");
      assert.deepEqual(shown(), [
        ["CLEAVE!", -30, 3],
        [undefined, -7, undefined],
      ]);
    });
  });

  it("totals a volley from its first arrow on, once each", () => {
    withFight(({ hit, draw, shown }) => {
      for (let i = 0; i < 5; i++) {
        hit({ id: "mob" + i, hid: "Archer", damage: 100, source: "5shot", pid: "p" + i });
        draw("-100", "mob" + i);
      }
      assert.deepEqual(shown(), [["5-SHOT!", -500, 5]]);
    });
  });

  it("puts STAB! over its number, which takes in no plain hit", () => {
    withFight(({ hit, draw, shown, names }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT, skillNames: true } });
      hit({ id: "mob0", hid: "Stabber", damage: 40, source: "attack", pid: "a" });
      draw("-40", "mob0");
      hit({ id: "mob0", hid: "Stabber", damage: 5000, source: "quickstab", pid: "b" });
      draw("STAB!", "mob0", { color: "#41338B", size: "huge" });
      draw("-5000", "mob0");
      hit({ id: "mob0", hid: "Stabber", damage: 60, source: "attack", pid: "c" });
      draw("-60", "mob0");
      assert.deepEqual(shown(), [
        [undefined, -100, undefined],
        ["STAB!", -5000, undefined],
      ]);
      assert.deepEqual(names(), ["STAB!"]);
    });
  });

  it("draws no names by default, as the icon says it, and still keeps the hits apart", () => {
    withFight(({ hit, draw, shown, names, texts }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT } });
      hit({ id: "mob0", hid: "Stabber", damage: 5000, source: "quickstab", pid: "b" });
      draw("STAB!", "mob0", { color: "#41338B", size: "huge" });
      draw("-5000", "mob0");
      hit({ id: "mob0", hid: "Stabber", damage: 60, source: "attack", pid: "c" });
      draw("-60", "mob0");
      assert.deepEqual(names(), []);
      assert.deepEqual(texts(), ["-5,000", "-60"]);
      assert.deepEqual(shown().map(([, amount]) => amount), [-5000, -60]);
    });
  });

  it("puts a white rim around the watched character's numbers, dark outlines around all", () => {
    withFight(({ hit, draw }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT } });
      const win = (globalThis as any).window;
      // the hub has no `character`
      win.observing = win.entities.Archer;
      hit({ id: "mob0", hid: "Archer", damage: 40, source: "attack", pid: "a" });
      draw("-40", "mob0");
      hit({ id: "mob1", hid: "Stabber", damage: 50, source: "attack", pid: "b" });
      draw("-50", "mob1");
      const [own, other] = win.map.children;
      const [face] = own.children;
      assert.equal(own.style.stroke, "#ffffff");
      assert.deepEqual([face.text, face.style.stroke], ["-40", OUTLINE]);
      assert.ok(own.style.strokeThickness > face.style.strokeThickness);
      assert.deepEqual([other.style.stroke, other.children.length], [OUTLINE, 0]);
    });
  });

  it("merges a callout on a crowd, but not the watched one's, nor one far away", () => {
    const freezeAll = (mergeCallouts: boolean) => {
      let shown: string[] = [];
      withFight(({ draw, texts }) => {
        patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT, mergeCallouts } });
        const win = (globalThis as any).window;
        ["mob0", "mob1", "mob2", "mob3"].forEach((id, i) => (win.entities[id].real_x = i * 40));
        win.character = win.entities.mob3;
        for (const id of ["mob0", "mob1", "mob2", "mob3", "mob4"]) {
          draw("FREEZE!", id, { color: "freeze" });
        }
        shown = texts().sort();
      });
      return shown;
    };
    assert.deepEqual(freezeAll(true), ["FREEZE!", "FREEZE!", "FREEZE! ×3"]);
    assert.deepEqual(freezeAll(false), Array(5).fill("FREEZE!"));
  });

  it("spells out the client's M for magiport", () => {
    withFight(({ draw, texts }) => {
      draw("M", "mob0", { size: "huge", color: "#3E97AA" });
      assert.deepEqual(texts(), ["MAGIPORT!"]);
    });
  });

  it("groups plain monster hits by mob type only once crowd threshold is reached", () => {
    withFight(({ hit, draw, shown }) => {
      const win = (globalThis as any).window;
      // 4 goos spread across 120px + 1 bee nearby
      ["mob0", "mob1", "mob2", "mob3"].forEach((id, i) => {
        win.entities[id].mtype = "goo";
        win.entities[id].real_x = i * 40;
      });
      win.entities.mob4.mtype = "bee";
      win.entities.mob4.real_x = 10;

      patchSettings({
        combatText: {
          ...COMBAT_TEXT_PREFS_CURRENT,
          crowdMode: "mtype",
          crowdRadius: 160,
          crowdMinMobs: 4,
        },
      });
      hit({ id: "mob0", hid: "Archer", damage: 100, source: "attack", pid: "a1" });
      draw("-100", "mob0");
      hit({ id: "mob2", hid: "Archer", damage: 120, source: "attack", pid: "a2" });
      draw("-120", "mob2");
      hit({ id: "mob4", hid: "Archer", damage: 90, source: "attack", pid: "a3" });
      draw("-90", "mob4");

      // The two goo hits fold together; the bee stays separate.
      assert.deepEqual(
        shown().map(([, amount]) => amount).sort((a, b) => a - b),
        [-220, -90],
      );
    });
  });

  it("does not engage crowd grouping below crowdMinMobs", () => {
    withFight(({ hit, draw, shown }) => {
      const win = (globalThis as any).window;
      ["mob0", "mob1"].forEach((id, i) => {
        win.entities[id].mtype = "goo";
        win.entities[id].real_x = i * 10;
      });
      // Move other mobs far away so only 2 goos are in range
      ["mob2", "mob3", "mob4"].forEach((id) => {
        win.entities[id].mtype = "bee";
        win.entities[id].real_x = 900;
      });

      patchSettings({
        combatText: {
          ...COMBAT_TEXT_PREFS_CURRENT,
          crowdMode: "clump",
          crowdRadius: 48,
          crowdMinMobs: 4,
        },
      });
      hit({ id: "mob0", hid: "Archer", damage: 100, source: "attack", pid: "b1" });
      draw("-100", "mob0");
      hit({ id: "mob1", hid: "Archer", damage: 120, source: "attack", pid: "b2" });
      draw("-120", "mob1");

      assert.deepEqual(
        shown().map(([, amount]) => amount).sort((a, b) => a - b),
        [-120, -100],
      );
    });
  });
});
