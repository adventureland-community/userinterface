import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  __combatTextStashSizes,
  __resetCombatTextForTests,
  installCombatText,
} from "../src/host/combatText";

type Fn = (d: unknown) => void;
function fakeSocket(id: string) {
  const _callbacks: Record<string, Fn[]> = {};
  return {
    id,
    _callbacks,
    on(ev: string, fn: Fn) {
      (_callbacks["$" + ev] ||= []).push(fn);
    },
    off(ev: string, fn: Fn) {
      _callbacks["$" + ev] = (_callbacks["$" + ev] || []).filter((f) => f !== fn);
    },
    emit(ev: string, d: unknown) {
      for (const f of _callbacks["$" + ev] || []) f(d);
    },
  };
}

function withWindow(extra: Record<string, unknown>, run: () => void): void {
  const g = globalThis as { window?: unknown };
  const prev = g.window;
  g.window = {
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    entities: {},
    ...extra,
  };
  try {
    run();
  } finally {
    if (prev === undefined) delete g.window;
    else g.window = prev;
  }
}

describe("combat text hit stashes", () => {
  it("drops stashes for targets no d_text ever claimed", () => {
    const socket = fakeSocket("a");
    const realNow = performance.now;
    let t = 1000;
    performance.now = () => t;
    try {
      withWindow({ socket }, () => {
        installCombatText();
        // 200 one-off mobs, each hit once and never drawn (dead / offscreen).
        for (let i = 0; i < 200; i++) {
          socket.emit("hit", { id: "mob" + i, hid: "me", damage: 50 });
          socket.emit("hit", { id: "mob" + i, hid: "me", damage: 9, source: "burn" });
          t += 1;
        }
        assert.ok(__combatTextStashSizes().hits > 100);
        t += 1000;
        socket.emit("hit", { id: "fresh", hid: "other", damage: 5 });
        // Non-AoE hits do not open a blast pack (Ranger multishot stays out).
        assert.deepEqual(__combatTextStashSizes(), { hits: 1, burns: 0, blasts: 0 });
        __resetCombatTextForTests();
      });
    } finally {
      performance.now = realNow;
    }
  });

  it("opens a blast pack only for aoe / cleave hits", () => {
    const socket = fakeSocket("a");
    const realNow = performance.now;
    let t = 1000;
    performance.now = () => t;
    try {
      withWindow({ socket }, () => {
        installCombatText();
        // Ranger-style multishot: many targets, no aoe flag.
        for (let i = 0; i < 5; i++) {
          socket.emit("hit", {
            id: "m" + i,
            hid: "ranger",
            damage: 40,
            source: "5shot",
          });
          t += 10;
        }
        assert.equal(__combatTextStashSizes().blasts, 0);

        // True AoE: server sets aoe, and runs one attack (own pid) per mob.
        for (let i = 0; i < 4; i++) {
          socket.emit("hit", {
            id: "c" + i,
            hid: "warrior",
            damage: 20,
            source: "cleave",
            aoe: true,
            pid: "cl" + i,
          });
          t += 10;
        }
        assert.equal(__combatTextStashSizes().blasts, 1);

        // 3shot with explosion: each arrow (pid) + its splash is its own pack.
        for (const pid of ["p1", "p2", "p3"]) {
          socket.emit("hit", { id: pid + "-main", hid: "ranger2", damage: 50, source: "3shot", pid });
          socket.emit("hit", { id: pid + "-s", hid: "ranger2", damage: 9, source: "3shot", pid, splash: true });
        }
        assert.equal(__combatTextStashSizes().blasts, 4);
        __resetCombatTextForTests();
      });
    } finally {
      performance.now = realNow;
    }
  });
});
