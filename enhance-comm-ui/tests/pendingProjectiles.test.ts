/**
 * In-flight HP-bar ghosts from projectiles.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  clearPendingProjectiles,
  getPendingHpDelta,
  getHpBarGhosts,
  ingestPendingAction,
  clearPendingByHit,
  isInstantAction,
  targetIsOneHp,
} from "../src/meters/pendingProjectiles";
import type { ActionEvent, DamageEvent } from "../src/sockets/hub";

afterEach(() => {
  clearPendingProjectiles();
  const g = globalThis as { window?: any };
  if (g.window) {
    delete g.window.entities;
    delete g.window.G;
  }
});

function withWindow(partial: {
  entities?: Record<string, any>;
  G?: Record<string, any>;
}): void {
  const g = globalThis as { window?: any };
  if (!g.window) g.window = {};
  if (partial.entities) g.window.entities = partial.entities;
  if (partial.G) g.window.G = partial.G;
}

function action(partial: Partial<ActionEvent>): ActionEvent {
  return {
    at: partial.at != null ? partial.at : 1_000_000,
    ...partial,
  };
}

describe("pendingProjectiles", () => {
  it("sums pending damage and heal per target from actions", () => {
    ingestPendingAction(
      action({
        pid: "a1",
        target: "boss1",
        damage: 1000,
        eta: 500,
      }),
    );
    ingestPendingAction(
      action({
        pid: "a2",
        target: "boss1",
        damage: 250,
        eta: 500,
      }),
    );
    ingestPendingAction(
      action({
        pid: "h1",
        target: "boss1",
        heal: 400,
        eta: 500,
      }),
    );
    ingestPendingAction(
      action({
        pid: "other",
        target: "boss2",
        damage: 9000,
        eta: 500,
      }),
    );
    assert.deepEqual(getPendingHpDelta("boss1", 1_000_000), {
      damage: 1250,
      heal: 400,
    });
    assert.deepEqual(getHpBarGhosts("boss1", 1_000_000).pendingDamage, 1250);
    assert.deepEqual(getPendingHpDelta("boss2", 1_000_000), {
      damage: 9000,
      heal: 0,
    });
  });

  it("on hit: clears pending — no recent flash (bar HP already moved)", () => {
    ingestPendingAction(
      action({ pid: "p1", target: "t1", damage: 500, eta: 800, at: 1_000_000 }),
    );
    clearPendingByHit({
      pid: "p1",
      target: "t1",
      damage: 520,
      at: 1_000_100,
    } as DamageEvent);
    assert.deepEqual(getHpBarGhosts("t1", 1_000_100), {
      pendingDamage: 0,
      pendingHeal: 0,
    });
  });

  it("miss still clears pending pid", () => {
    ingestPendingAction(
      action({ pid: "m1", target: "t1", damage: 400, eta: 300, at: 1_000_000 }),
    );
    clearPendingByHit({
      pid: "m1",
      target: "t1",
      damage: 400,
      miss: true,
      at: 1_000_100,
    } as DamageEvent);
    assert.equal(getHpBarGhosts("t1", 1_000_100).pendingDamage, 0);
  });

  it("prunes after max(ETA, min-visible) + grace", () => {
    ingestPendingAction(
      action({
        pid: "late",
        target: "t1",
        damage: 100,
        eta: 200,
        at: 1_000_000,
      }),
    );
    assert.equal(getPendingHpDelta("t1", 1_000_650).damage, 100);
    assert.equal(getPendingHpDelta("t1", 1_000_701).damage, 0);
  });

  it("ignores instant / pid-less / zero-amount actions", () => {
    assert.equal(
      isInstantAction(
        action({
          pid: "x",
          target: "t",
          damage: 1,
          raw: { instant: true },
        }),
      ),
      true,
    );
    assert.equal(isInstantAction(action({ target: "t", damage: 1 })), true);
    ingestPendingAction(
      action({ pid: "z", target: "t", damage: 0, heal: 0, eta: 100 }),
    );
    assert.deepEqual(getPendingHpDelta("t"), { damage: 0, heal: 0 });
  });

  it("1hp targets clamp each in-flight shot to 1 damage (Snowman)", () => {
    withWindow({
      entities: {
        snow1: { id: "snow1", mtype: "snowman", "1hp": 1, hp: 1200, max_hp: 1200 },
      },
    });
    assert.equal(targetIsOneHp("snow1"), true);
    ingestPendingAction(
      action({
        pid: "s1",
        target: "snow1",
        damage: 4800,
        eta: 500,
        at: 1_000_000,
      }),
    );
    ingestPendingAction(
      action({
        pid: "s2",
        target: "snow1",
        damage: 3200,
        eta: 500,
        at: 1_000_000,
      }),
    );
    // Full predicted damage would paint nearly the whole bar; 1hp means 1+1.
    assert.deepEqual(getHpBarGhosts("snow1", 1_000_000), {
      pendingDamage: 2,
      pendingHeal: 0,
    });
  });

  it("1hp via G.monsters[mtype] when live entity omits the flag", () => {
    withWindow({
      entities: {
        snow2: { id: "snow2", mtype: "snowman", hp: 900, max_hp: 1200 },
      },
      G: { monsters: { snowman: { "1hp": true } } },
    });
    assert.equal(targetIsOneHp("snow2"), true);
    ingestPendingAction(
      action({
        pid: "g1",
        target: "snow2",
        damage: 9999,
        eta: 400,
        at: 1_000_000,
      }),
    );
    assert.equal(getHpBarGhosts("snow2", 1_000_000).pendingDamage, 1);
  });
});
