import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  getFarmStats,
  resetFarmSession,
  startFarmSession,
  updateFarmContext,
} from "../src/kpi/farmSession";
import * as sessionKills from "../src/kpi/sessionKills";
import { startSocketHub } from "../src/sockets/hub";
import { liteAwarePanelVisible } from "../src/lib/perfPrefs";
import { loadSettings } from "../src/lib/settings";

type Win = typeof globalThis & { window: any };

const realNow = Date.now;
let now = 0;
let handlers: Record<string, Array<(data: any) => void>> = {};
let stops: Array<() => void> = [];
let nextSocket = 0;

function emit(event: string, data: any): void {
  const list = handlers[event] || [];
  for (let i = 0; i < list.length; i++) list[i](data);
}

/** The 100ms HUD tick: reads the entities the game client has drawn. */
function tick(ms = 100): void {
  now += ms;
  updateFarmContext(Object.values((globalThis as Win).window.entities) as any);
}

function player(id: string, party?: string, x = 0): any {
  return { id, name: id, type: "character", player: true, party, x, y: 0 };
}

function monster(id: string, target?: string, x = 50, mtype = "crab"): any {
  return { id, type: "monster", mtype, target, x, y: 0 };
}

function draw(...ents: any[]): void {
  const entities = (globalThis as Win).window.entities;
  for (let i = 0; i < ents.length; i++) entities[ents[i].id] = ents[i];
}

/** Stock `on_disappear` runs before our listener and moves the entity. */
function die(id: string, extra: Record<string, unknown> = {}): void {
  const entities = (globalThis as Win).window.entities;
  if (entities[id]) {
    entities["DEAD" + id] = entities[id];
    entities[id].dead = true;
    delete entities[id];
  }
  emit("death", { id, luckm: 1, ...extra });
}

function hit(hid: string, id: string, extra: Record<string, unknown> = {}): void {
  emit("hit", { hid, id, damage: 500, source: "attack", ...extra });
}

function observe(id: string, party?: string): void {
  const me = player(id, party);
  (globalThis as Win).window.observing = me;
  draw(me);
}

beforeEach(() => {
  now = 1_000_000;
  Date.now = () => now;
  handlers = {};
  (globalThis as Win).window = {
    setInterval: () => 0,
    clearInterval: () => {},
    observing: null,
    entities: {},
    character: null,
    socket: {
      id: `s${++nextSocket}`,
      on: (event: string, fn: (data: any) => void) => {
        (handlers[event] ||= []).push(fn);
      },
    },
  };
  stops = [startSocketHub(), startFarmSession()];
  observe("Me", "Me");
  resetFarmSession();
  tick();
});

afterEach(() => {
  for (let i = 0; i < stops.length; i++) stops[i]();
  Date.now = realNow;
  delete (globalThis as Win).window;
});

describe("kill credit", () => {
  it("counts a monster we killed", () => {
    draw(monster("1", "Me"));
    tick();
    hit("Me", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 1);
    assert.equal(getFarmStats().byMtype[0].mtype, "crab");
  });

  it("does not count a stranger's kill next to us", () => {
    draw(player("Stranger"), monster("1", "Stranger"));
    tick();
    hit("Stranger", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 0);
  });

  it("does not count a stranger's one-shot of an idle monster next to us", () => {
    draw(player("Stranger"), monster("1"));
    tick();
    hit("Stranger", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 0);
  });

  it("does not count a nearby monster that despawned", () => {
    draw(monster("1"));
    tick();
    die("1");
    assert.equal(getFarmStats().total, 0);
  });

  it("gives a monster aggroed on a stranger to the stranger, as the server does", () => {
    draw(player("Stranger"), monster("1", "Stranger"));
    tick();
    hit("Me", "1");
    hit("Me", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 0);
  });

  it("counts a party member's kill far away from us", () => {
    draw(player("Ally", "Me", 650), monster("1", undefined, 650));
    tick();
    hit("Ally", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 1);
  });

  it("still knows a party member who just left the screen", () => {
    draw(player("Ally", "Me", 650), monster("1", "Ally", 600));
    tick();
    delete (globalThis as Win).window.entities.Ally;
    tick();
    now += 10_000;
    tick();
    hit("Ally", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 1);
  });

  it("knows our party while the observed character is off-screen", () => {
    (globalThis as Win).window.observing = player("Me", "Lead");
    delete (globalThis as Win).window.entities.Me;
    draw(player("Ally", "Lead"), monster("1", "Ally"));
    tick();
    hit("Ally", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 1);
  });

  it("counts a monster that died to our damage return", () => {
    draw(monster("1", undefined, 600));
    tick();
    emit("hit", { hid: "1", id: "Me", damage: 100, dreturn: 40 });
    die("1");
    assert.equal(getFarmStats().total, 1);
  });

  it("credits a co-op boss from the points in its death packet", () => {
    draw(monster("1", "Stranger", 600, "franky"));
    tick();
    die("1", { points: { Stranger: 9000, Me: 1200 } });
    draw(monster("2", "Me", 50, "franky"));
    tick();
    die("2", { points: { Stranger: 9000 } });
    assert.equal(getFarmStats().total, 1);
  });

  it("counts one death once", () => {
    draw(monster("1", "Me"));
    tick();
    hit("Me", "1", { kill: true });
    die("1");
    emit("death", { id: "1" });
    assert.equal(getFarmStats().total, 1);
  });
});

describe("kills the HUD tick never saw", () => {
  it("counts a monster killed between two ticks", () => {
    draw(monster("1"));
    hit("Me", "1", { kill: true });
    die("1");
    assert.equal(getFarmStats().total, 1);
    assert.equal(getFarmStats().byMtype[0].mtype, "crab");
  });

  it("counts every kill in a hidden tab, where entities go stale", () => {
    // Hidden tab: no draw, so window.entities never gets these monsters.
    for (let i = 0; i < 50; i++) {
      const id = `h${i}`;
      emit("entities", {
        type: "xy",
        players: [],
        monsters: [{ id, type: "crab", x: 50, y: 0 }],
      });
      now += 1_000;
      hit("Me", id, { kill: true });
      die(id);
    }
    const stats = getFarmStats();
    assert.equal(stats.total, 50);
    assert.equal(stats.byMtype[0].count, 50);
  });

  it("counts a monster whose type was never sent, but only in the total", () => {
    hit("Me", "ghost", { kill: true });
    die("ghost");
    assert.equal(getFarmStats().total, 1);
    assert.equal(getFarmStats().byMtype.length, 0);
  });
});

describe("a shared farm spot", () => {
  it("counts 40 crabs and 40 one-shot bees of ours, and no goos of a stranger", () => {
    draw(player("Stranger"));
    const spawn = (id: string, mtype: string, target?: string): void => {
      emit("entities", {
        type: "xy",
        players: [],
        monsters: [{ id, type: mtype, target, x: 50, y: 0 }],
      });
      draw(monster(id, target, 50, mtype));
    };
    for (let i = 0; i < 40; i++) {
      spawn(`c${i}`, "crab", "Me");
      tick(250);
      hit("Me", `c${i}`, { kill: true });
      die(`c${i}`);

      spawn(`b${i}`, "bee");
      hit("Me", `b${i}`, { kill: true });
      die(`b${i}`);

      spawn(`g${i}`, "goo", "Stranger");
      tick(250);
      hit("Stranger", `g${i}`, { kill: true });
      die(`g${i}`);
    }
    const counts: Record<string, number> = {};
    const rows = getFarmStats().byMtype;
    for (let i = 0; i < rows.length; i++) counts[rows[i].mtype] = rows[i].count;
    assert.deepEqual(counts, { crab: 40, bee: 40 });
    assert.equal(getFarmStats().total, 80);
  });
});

describe("kill rates", () => {
  function kill(id: string, by = "Me"): void {
    draw(monster(id, by));
    tick();
    hit(by, id, { kill: true });
    die(id);
  }

  it("measures from the start of the session, not from the first kill", () => {
    tick(59_900);
    kill("1");
    const stats = getFarmStats();
    assert.equal(Math.round(stats.killsPerMinute || 0), 1);
    assert.equal(Math.round(stats.killsPerHour || 0), 60);
    assert.equal(Math.round(stats.killsPerDay || 0), 1440);
  });

  it("is no downtime while a pack takes long to die", () => {
    kill("1");
    draw(monster("2", "Me"));
    for (let i = 0; i < 30; i++) {
      hit("Me", "2");
      tick(1_000);
    }
    assert.equal(getFarmStats().downtimePct, 0);
    for (let i = 0; i < 38; i++) tick(1_000);
    assert.equal(getFarmStats().downtimePct, 46);
  });

  it("starts over when another character is observed", () => {
    kill("1");
    observe("Other");
    tick();
    assert.equal(getFarmStats().total, 0);
    tick(59_900);
    kill("2", "Other");
    assert.equal(getFarmStats().total, 1);
    assert.equal(Math.round(getFarmStats().killsPerMinute || 0), 1);
  });

  it("does not book the difference between two characters' purses as gold", () => {
    (globalThis as Win).window.observing.gold = 1_000;
    tick();
    observe("Rich");
    (globalThis as Win).window.observing.gold = 5_000_000;
    tick(6_000);
    tick(6_000);
    assert.equal(getFarmStats().goldGained, 0);
  });

  it("charts the kills that happened", () => {
    const series = (sessionKills as any).getKillRateSeries;
    assert.equal(typeof series, "function");
    for (let i = 0; i < 60; i++) {
      tick(900);
      kill(`a${i}`);
    }
    const busy = series();
    assert.ok(Math.abs(busy[busy.length - 1] - 60) <= 1);
    tick(90_000);
    const idle = series();
    assert.equal(idle[idle.length - 1], 0);
    assert.ok(Math.max(...idle) > 0);
  });
});

describe("factory defaults", () => {
  it("shows the Farm panel on desktop", () => {
    const settings = loadSettings();
    assert.equal(settings.panelVisible.kills, true);
    assert.equal(
      liteAwarePanelVisible("kills", settings.panelVisible, { lite: false }),
      true,
    );
  });
});

it("does not count the wait after a Reset as downtime", () => {
  draw(monster("1", "Me"));
  tick();
  hit("Me", "1", { kill: true });
  die("1");
  tick();
  resetFarmSession();
  for (let i = 0; i < 300; i++) tick(1_000);
  for (let k = 0; k < 30; k++) {
    draw(monster(`k${k}`, "Me"));
    tick(1_000);
    hit("Me", `k${k}`, { kill: true });
    die(`k${k}`);
    tick(1_000);
  }
  assert.equal(getFarmStats().downtimePct, 0);
});
