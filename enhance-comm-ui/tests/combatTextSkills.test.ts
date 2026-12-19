import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMBAT_TEXT_PREFS_CURRENT } from "../src/lib/combatTextSettings";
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

  it("draws no names by default, leaves STAB! a callout, and still keeps the hits apart", () => {
    withFight(({ hit, draw, shown, names, texts }) => {
      patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT } });
      hit({ id: "mob0", hid: "Stabber", damage: 5000, source: "quickstab", pid: "b" });
      draw("STAB!", "mob0", { color: "#41338B", size: "huge" });
      draw("-5000", "mob0");
      hit({ id: "mob0", hid: "Stabber", damage: 60, source: "attack", pid: "c" });
      draw("-60", "mob0");
      assert.deepEqual(names(), []);
      assert.equal(texts()[0], "STAB!");
      assert.deepEqual(shown().slice(1).map(([, amount]) => amount), [-5000, -60]);
    });
  });

  it("spells out the client's M for magiport", () => {
    withFight(({ draw, texts }) => {
      draw("M", "mob0", { size: "huge", color: "#3E97AA" });
      assert.deepEqual(texts(), ["MAGIPORT!"]);
    });
  });
});
