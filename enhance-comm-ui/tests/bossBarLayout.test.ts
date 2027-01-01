/** Boss bars: one line inside the bar in ECU; a theme gets target and effects to place itself. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { EntityLike } from "../src/host/globals";
import { patchSettings } from "../src/lib/settings";
import { EffectsRow } from "../src/ui/chrome/EffectsRow";
import { ObservedUnit } from "../src/ui/chrome/ObservedUnit";
import { VitalsColumn } from "../src/ui/chrome/VitalsColumn";

type Node = { type: any; props: any; children: any[] };

const isAggro = (node: Node) =>
  String(node.props?.className).startsWith("comm-boss-aggro");

function find(node: any, match: (node: Node) => boolean): Node | undefined {
  if (!node?.children) return undefined;
  if (match(node)) return node;
  for (const child of node.children.flat()) {
    const found = find(child, match);
    if (found) return found;
  }
  return undefined;
}

const boss: EntityLike = {
  id: "7",
  type: "monster",
  mtype: "franky",
  hp: 50,
  max_hp: 100,
  mp: 5,
  max_mp: 10,
};

const drawBoss = (): Node =>
  ObservedUnit({
    entity: boss,
    effectsBeside: true,
    effectsMaxVisible: 3,
    midLabel: "TTK 10s",
    trailing: "50%",
    aggroLabel: "Tank",
    aggroCtype: "warrior",
  });

describe("boss bar layout", () => {
  const win = ((globalThis as any).window ??= globalThis);
  const react = win.React;
  before(() => {
    win.React = {
      createElement: (type: any, props: any, ...children: any[]) => ({
        type,
        props,
        children,
      }),
    };
  });
  after(() => {
    win.React = react;
    patchSettings({ theme: "ecu" });
  });

  it("keeps everything in the bar in ECU", () => {
    patchSettings({ theme: "ecu" });
    const bar = find(drawBoss(), ({ type }) => type === VitalsColumn)!;
    assert.deepEqual(find(bar, isAggro)?.children, ["Tank"]);
    assert.equal(bar.props.target, undefined);
    const effects = find(bar, ({ type }) => type === EffectsRow);
    assert.equal(effects?.props.maxVisible, 3);
  });

  it("hands target and effects to a themed bar", () => {
    patchSettings({ theme: "cow-retro" });
    const unit = drawBoss();
    const bar = find(unit, ({ type }) => type === VitalsColumn)!;
    assert.ok(find(bar, ({ children }) => children.includes("TTK 10s")));
    assert.equal(find(bar, isAggro), undefined);

    assert.deepEqual(bar.props.target, { name: "Tank", ctype: "warrior" });

    assert.equal(bar.props.effects.type, EffectsRow);
    assert.equal(bar.props.effects.props.maxVisible, 0);
    // Only there, not a second time in or under the bar.
    assert.equal(find(unit, ({ type }) => type === EffectsRow), undefined);
  });
});
