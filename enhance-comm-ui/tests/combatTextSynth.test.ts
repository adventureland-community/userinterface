import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hitQualifiesForAoePack,
  syntheticFloatersFromHit,
} from "../src/lib/combatTextSynth";

describe("syntheticFloatersFromHit", () => {
  it("emits blue MP absorb on the target for mana shield", () => {
    assert.deepEqual(
      syntheticFloatersFromHit({
        id: "pally",
        hid: "mob",
        damage: 0,
        mp_damage: 42,
        shield_reaction: "mshield",
      }),
      [{ targetId: "pally", text: "-42", color: "mp", kind: "status" }],
    );
  });

  it("still emits MP absorb when some HP damage leaks through", () => {
    const crumbs = syntheticFloatersFromHit({
      id: "pally",
      hid: "mob",
      damage: 100,
      mp_damage: 20,
    });
    assert.deepEqual(crumbs, [
      { targetId: "pally", text: "-20", color: "mp", kind: "status" },
    ]);
  });

  it("emits lifesteal and manasteal on the attacker", () => {
    const crumbs = syntheticFloatersFromHit({
      id: "mob",
      hid: "rogue",
      damage: 50,
      lifesteal: 12,
      manasteal: 8,
    });
    assert.deepEqual(crumbs, [
      { targetId: "rogue", text: "+12", color: "lifesteal", kind: "lifesteal" },
      { targetId: "rogue", text: "+8", color: "mp", kind: "status" },
    ]);
  });

  it("emits Aether Shield MP restore on the target", () => {
    assert.deepEqual(
      syntheticFloatersFromHit({
        id: "pally",
        hid: "mage",
        damage: 200,
        mp_restored: 35,
        shield_reaction: "aether_shield",
      }),
      [{ targetId: "pally", text: "+35", color: "mp", kind: "status" }],
    );
  });

  it("emits Guardian's Oath MP restore on the guardian", () => {
    assert.deepEqual(
      syntheticFloatersFromHit({
        id: "ward",
        hid: "mob",
        damage: 50,
        redirected: 350,
        guardian: "Guardian",
        guardian_mp: 100,
      }),
      [{ targetId: "Guardian", text: "+100", color: "mp", kind: "status" }],
    );
  });

  it("skips evade / miss / heal packets", () => {
    assert.deepEqual(
      syntheticFloatersFromHit({ id: "a", hid: "b", evade: true, mp_damage: 9 }),
      [],
    );
    assert.deepEqual(
      syntheticFloatersFromHit({ id: "a", hid: "b", miss: true, lifesteal: 9 }),
      [],
    );
    assert.deepEqual(
      syntheticFloatersFromHit({ id: "a", hid: "b", heal: 40, mp_damage: 9 }),
      [],
    );
  });
});

describe("hitQualifiesForAoePack", () => {
  it("accepts server aoe / cleave, rejects multishot", () => {
    assert.equal(hitQualifiesForAoePack({ aoe: true, source: "shadowstrike" }), true);
    assert.equal(hitQualifiesForAoePack({ source: "cleave" }), true);
    assert.equal(hitQualifiesForAoePack({ source: "3shot" }), false);
    assert.equal(hitQualifiesForAoePack({ source: "5shot" }), false);
    assert.equal(hitQualifiesForAoePack({ source: "attack", damage: 10 }), false);
  });
});
