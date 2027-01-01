import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  armFollowForceCenter,
  installCameraPan,
  lockCamera,
  setFollowCamera,
} from "../src/host/cameraPan";

describe("Follow hard-snap retile thrash", () => {
  it("does not force a full tile rebuild on every few-px hard snap", () => {
    const prev = (globalThis as { window?: unknown }).window;
    let retiles = 0;
    const hero = { id: "Hero", name: "Hero", real_x: 10, real_y: 20, type: "character", player: true };
    (globalThis as { window: any }).window = {
      current_map: "main",
      current_in: "main",
      server_region: "EU",
      server_identifier: "I",
      innerWidth: 1440,
      innerHeight: 900,
      width: 1440,
      height: 900,
      observing: hero,
      entities: { Hero: hero },
      map: { real_x: 10, real_y: 20, map_name: "main", x: 0, y: 0 },
      socket: { emit() {} },
      position_map() {},
      retile_the_map() {
        retiles++;
      },
      addEventListener() {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      setTimeout: () => 1,
    };
    try {
      installCameraPan();
      setFollowCamera(true);
      // Force-center (focus click / rim) makes every frame a hard snap.
      armFollowForceCenter(60_000);
      const w = window as any;
      w.position_map(); // first snap primes the tiles
      retiles = 0;
      for (let i = 0; i < 20; i++) {
        hero.real_x += 1;
        w.position_map();
      }
      assert.equal(w.map.real_x, hero.real_x, "camera still hard-centers");
      assert.ok(retiles <= 1, `expected ≤1 forced retile for 20px of walking, got ${retiles}`);
    } finally {
      setFollowCamera(false);
      lockCamera();
      if (prev === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window: unknown }).window = prev;
    }
  });
});
