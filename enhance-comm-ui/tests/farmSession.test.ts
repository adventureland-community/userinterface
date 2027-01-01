import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  getFarmStats,
  ingestFarmLoot,
  recordPurse,
  resetFarmSession,
  startFarmSession,
} from "../src/kpi/farmSession";

type Win = typeof globalThis & {
  window: Record<string, unknown>;
};

function installWindow(partial: Record<string, unknown>): void {
  (globalThis as Win).window = {
    setInterval: () => 0,
    clearInterval: () => {},
    ...partial,
  };
}

beforeEach(() => {
  installWindow({
    observing: { id: "p1", name: "Farmer", gold: 1000 },
    entities: {},
    character: null,
  });
  resetFarmSession();
});

afterEach(() => {
  resetFarmSession();
  delete (globalThis as Win).window;
});

describe("farmSession", () => {
  it("tracks loot items", () => {
    const stop = startFarmSession();
    ingestFarmLoot({
      items: [
        { name: "hpots", q: 3 },
        { name: "shadowstone", q: 1, level: 0 },
      ],
      at: Date.now(),
    });
    const stats = getFarmStats();
    assert.equal(stats.goldGained, 0);
    assert.equal(stats.loot.length, 2);
    let hpotsQ = 0;
    for (let i = 0; i < stats.loot.length; i++) {
      if (stats.loot[i].name === "hpots") hpotsQ = stats.loot[i].q;
    }
    assert.equal(hpotsQ, 3);
    stop();
  });

  const purse = (name: string, at: number, gold: number, items: unknown[] = [], slots = {}) =>
    recordPurse({ name, at, gold, items, slots });

  it("adds up what the party's purses gain, over the time measured", () => {
    purse("Farmer", 0, 5_000_000);
    purse("Healer", 5_000, 900);
    assert.equal(getFarmStats().goldPerMinute, null);
    purse("Farmer", 20_000, 5_000_600);
    purse("Healer", 25_000, 1_500);
    const stats = getFarmStats();
    assert.equal(stats.goldGained, 1_200);
    assert.equal(stats.goldPerMinute, 3_600);
    assert.equal(stats.goldPerHour, 216_000);
  });

  it("rates a rare drop over the whole time measured", () => {
    purse("Farmer", 0, 0);
    purse("Farmer", 60_000, 0);
    purse("Farmer", 120_000, 0, [{ name: "ring" }]);
    const stats = getFarmStats();
    assert.equal(stats.loot[0].perMin, 0.5);
    assert.equal(stats.lootPerMinute, 0.5);
  });

  it("starts the gold trend once every fighter was measured", () => {
    purse("Farmer", 100_000, 0);
    purse("Healer", 101_000, 0);
    purse("Farmer", 120_000, 1_000);
    assert.deepEqual(getFarmStats().goldSeries, []);
    purse("Healer", 121_000, 1_000);
    assert.deepEqual(getFarmStats().goldSeries, [6_000]);
  });

  it("leaves out an interval in which gold was sent away", () => {
    purse("Farmer", 0, 45_000_000);
    purse("Farmer", 20_000, 45_000_300);
    purse("Farmer", 40_000, 200);
    purse("Farmer", 60_000, 500);
    const stats = getFarmStats();
    assert.equal(stats.goldGained, 600);
    assert.equal(stats.goldPerMinute, 900);
  });

  it("does not book a long gap between snapshots", () => {
    purse("Farmer", 0, 0);
    purse("Farmer", 10 * 60_000, 9_000);
    assert.equal(getFarmStats().goldGained, 0);
  });

  it("finds loot in the bag, not in gear swaps or potions", () => {
    (globalThis as Win).window.G = { items: { hpot0: { type: "pot" } } };
    const sword = { name: "blade", level: 7 };
    purse("Farmer", 0, 0, [{ name: "candycane", q: 3 }, null], { mainhand: sword });
    purse("Farmer", 20_000, 10, [{ name: "candycane", q: 5 }, sword, { name: "hpot0", q: 200 }, { name: "ornament" }]);
    assert.deepEqual(
      getFarmStats().loot.map(({ name, q }) => [name, q]),
      [["candycane", 2], ["ornament", 1]],
    );
  });

  it("does not book gold sent between own fighters, whichever is read first", () => {
    purse("Sender", 0, 5_000_000);
    purse("Farmer", 1_000, 0);
    purse("Sender", 20_000, 0);
    purse("Farmer", 21_000, 5_000_100);
    assert.equal(getFarmStats().goldGained, 0);
    resetFarmSession();
    purse("Farmer", 0, 0);
    purse("Sender", 1_000, 5_000_000);
    purse("Farmer", 20_000, 5_000_100);
    purse("Sender", 21_000, 0);
    assert.equal(getFarmStats().goldGained, 0);
    assert.equal(getFarmStats().goldPerMinute, null);
    assert.deepEqual(getFarmStats().goldSeries.filter((rate) => rate > 0), []);
  });

  it("keeps farmed gold when another fighter buys potions", () => {
    purse("Buyer", 0, 1_000);
    purse("Farmer", 1_000, 0);
    purse("Buyer", 20_000, 0);
    purse("Farmer", 21_000, 6_000);
    assert.equal(getFarmStats().goldGained, 6_000);
  });

  it("still measures gold and spots transfers at a 10 minute interval", () => {
    const slow = (name: string, at: number, gold: number) =>
      recordPurse({ name, at, gold, items: [], slots: {}, everyMs: 600_000 });
    slow("Sender", 0, 5_000_000);
    slow("Farmer", 1_000, 0);
    slow("Farmer", 601_000, 6_000);
    assert.equal(getFarmStats().goldGained, 6_000);
    slow("Sender", 1_200_000, 5_000_000);
    slow("Sender", 1_800_000, 0);
    slow("Farmer", 1_201_000, 12_000);
    slow("Farmer", 1_801_000, 5_018_000);
    assert.equal(getFarmStats().goldGained, 12_000);
  });

  it("does not book bank withdrawals", () => {
    const bank = (at: number, gold: number, banked: boolean, items: unknown[] = []) =>
      recordPurse({ name: "Farmer", at, gold, items, slots: {}, banked });
    bank(0, 0, false);
    bank(20_000, 10_000_000, true, [{ name: "ornamentstaff" }]);
    bank(40_000, 20_000_000, false, [{ name: "ornamentstaff" }, { name: "gem0" }]);
    assert.equal(getFarmStats().goldGained, 0);
    assert.equal(getFarmStats().loot.length, 0);
    bank(60_000, 20_000_500, false, [{ name: "ornamentstaff" }, { name: "gem0" }]);
    assert.equal(getFarmStats().goldGained, 500);
  });

  it("reset clears loot and gold", () => {
    startFarmSession();
    ingestFarmLoot({
      items: [{ name: "gem0", q: 2 }],
      at: Date.now(),
    });
    resetFarmSession();
    const stats = getFarmStats();
    assert.equal(stats.loot.length, 0);
    assert.equal(stats.goldGained, 0);
  });

  it("attributes loot to fromMtype for glance top drops", () => {
    startFarmSession();
    ingestFarmLoot({
      at: Date.now(),
      fromMtype: "crab",
      items: [
        { name: "seashell", q: 41 },
        { name: "crabclaw", q: 2 },
      ],
    });
    const stats = getFarmStats();
    const top = stats.topDropByMtype.crab;
    assert.ok(top);
    assert.equal(top.name, "seashell");
    assert.equal(top.q, 41);
  });
});
