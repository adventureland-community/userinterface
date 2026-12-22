import assert from "node:assert/strict";
import { it } from "node:test";
import {
  getStats,
  resetKillSession,
  startSessionKills,
  updateKillContext,
} from "../src/kpi/sessionKills";
import { startSocketHub } from "../src/sockets/hub";

it("counts kills of mobs a hidden tab only knows from packets", () => {
  const handlers: Record<string, (data: unknown) => void> = {};
  const host = globalThis as any;
  const before = host.window;
  // The client adds nobody to `entities` while hidden, and no HUD tick runs.
  host.window = {
    setInterval: () => 1,
    clearInterval: () => {},
    observing: { id: "Brick", name: "Brick" },
    entities: {},
    socket: { id: "s1", on: (event: string, fn: any) => (handlers[event] = fn) },
  };
  const stopHub = startSocketHub();
  const stopKills = startSessionKills();
  try {
    resetKillSession();
    // the last tick before the tab was hidden
    updateKillContext([]);
    const players: unknown[] = [];
    handlers.entities({
      players,
      monsters: [
        { id: "1", type: "goo", target: "Brick" },
        { id: "2", type: "bee" },
        { id: "3", type: "crab", target: "Stranger" },
      ],
    });
    handlers.death({ id: "1" });
    handlers.hit({ id: "2", hid: "Brick", damage: 50 });
    handlers.death({ id: "2" });
    handlers.death({ id: "3" });
    const { total, byMtype, killsPerMinute } = getStats();
    assert.equal(total, 2);
    assert.deepEqual(byMtype.map((row) => row.mtype).sort(), ["bee", "goo"]);
    assert.ok(killsPerMinute! > 0);
  } finally {
    stopKills();
    stopHub();
    host.window = before;
  }
});
