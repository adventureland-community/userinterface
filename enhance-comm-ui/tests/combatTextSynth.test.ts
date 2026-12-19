import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aoePackKey,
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

describe("aoePackKey", () => {
  it("keys by attack pid, falls back to attacker for aoe / cleave", () => {
    assert.equal(aoePackKey({ hid: "r", pid: "a1", source: "3shot" }), "r:a1");
    assert.equal(aoePackKey({ hid: "r", pid: "a1", source: "3shot", splash: true }), "r:a1");
    assert.equal(aoePackKey({ hid: "w", aoe: true, source: "shadowstrike" }), "w");
    assert.equal(aoePackKey({ hid: "w", source: "cleave" }), "w");
    // Server gives every cleave target its own pid; still one pack per attacker.
    assert.equal(aoePackKey({ hid: "w", source: "cleave", aoe: true, pid: "x1" }), "w");
    assert.equal(aoePackKey({ hid: "r", source: "5shot" }), null);
    assert.equal(aoePackKey({ source: "cleave" }), null);
  });

  it("keys a volley by its cast, its explosions by their arrow", () => {
    const volley = { cleave: true, splash: true, volley: true };
    const arrow = { hid: "r", pid: "a1", source: "5shot" };
    assert.equal(aoePackKey(arrow, volley), "r:5shot");
    assert.equal(aoePackKey({ ...arrow, splash: true }, volley), "r:a1");
  });

  it("honours the cleave / splash toggles", () => {
    const off = { cleave: false, splash: false };
    assert.equal(aoePackKey({ hid: "w", source: "cleave", pid: "c" }, off), null);
    assert.equal(aoePackKey({ hid: "r", pid: "a", splash: true }, off), null);
    // Primary stays keyed but alone in its pid group → never packs.
    assert.equal(aoePackKey({ hid: "r", pid: "a" }, off), "r:a");
  });
});
