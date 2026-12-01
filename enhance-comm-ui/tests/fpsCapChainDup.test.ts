import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  __resetGameFpsCapForTests,
  installGameFpsCap,
  setGameFpsCapOptions,
} from "../src/host/gameFpsCap";

describe("FPS cap tab switch", () => {
  it("does not start extra draw loops on focus / blur / visibility", () => {
    const g = globalThis as { window?: unknown; document?: unknown };
    const prevW = g.window;
    const prevD = g.document;
    const winHandlers: Record<string, Array<() => void>> = {};
    const docHandlers: Record<string, Array<() => void>> = {};
    let queue: FrameRequestCallback[] = [];
    let draws = 0;
    const w: any = {
      requestAnimationFrame(cb: FrameRequestCallback) {
        queue.push(cb);
        return queue.length;
      },
      cancelAnimationFrame() {},
      addEventListener(ev: string, fn: () => void) {
        (winHandlers[ev] ||= []).push(fn);
      },
      removeEventListener() {},
      setInterval: () => 1,
      clearInterval() {},
      setTimeout: () => 1,
    };
    // Like game.js: global `draw` resolves to whatever window.draw is now.
    w.draw = function draw() {
      draws++;
      w.requestAnimationFrame(w.draw);
    };
    g.window = w;
    g.document = {
      hidden: false,
      hasFocus: () => true,
      addEventListener(ev: string, fn: () => void) {
        (docHandlers[ev] ||= []).push(fn);
      },
      removeEventListener() {},
      querySelector: () => null,
    };
    const frame = () => {
      const run = queue;
      queue = [];
      for (const cb of run) cb(0);
    };
    try {
      installGameFpsCap();
      // Uncapped while focused; the hook is still on for background throttling.
      setGameFpsCapOptions({ cap: 0 as never, whenHidden: true }, { persist: false });
      w.requestAnimationFrame(w.draw); // game boot
      frame();
      for (let i = 0; i < 5; i++) {
        winHandlers.blur?.forEach((f) => f());
        docHandlers.visibilitychange?.forEach((f) => f());
        winHandlers.focus?.forEach((f) => f());
        frame();
      }
      draws = 0;
      for (let i = 0; i < 10; i++) frame();
      assert.equal(draws, 10, "one game draw per frame after tab switches");
    } finally {
      __resetGameFpsCapForTests();
      if (prevW === undefined) delete g.window;
      else g.window = prevW;
      if (prevD === undefined) delete g.document;
      else g.document = prevD;
    }
  });
});
