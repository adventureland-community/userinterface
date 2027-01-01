import assert from "node:assert/strict";
import { afterEach, beforeEach, it, mock } from "node:test";
import { startPurseSampler, type PurseSnapshot } from "../src/host/purseSampler";

const host = globalThis as any;
let sockets: any[];
let seen: PurseSnapshot[];
let stop: () => void;

const own = (name: string, type: string, server = "USI") => ({ name, type, server, secret: `s-${name}` });
const secretOf = (socket: any): string => /secret=(.*)/.exec(socket.options.query)![1];
const welcome = (socket: any, name: string, gold: number): void =>
  socket.on.welcome({ character: { name, gold, items: [], slots: {} } });

const wait = (seconds: number): void => {
  for (let i = 0; i < seconds; i++) mock.timers.tick(1_000);
};

beforeEach(() => {
  mock.timers.enable({ apis: ["setInterval", "setTimeout", "Date"], now: 1_000_000 });
  sockets = [];
  seen = [];
  host.location = { protocol: "https:" };
  host.window = {
    setInterval, clearInterval, setTimeout, clearTimeout,
    server_address: "game.example", server_path: "/ws",
    observing: { id: "Tank", name: "Tank", party: "P" },
    entities: { Healer: { party: "P" }, Seller: { party: "P" }, Loner: { party: "Q" } },
    X: { characters: [own("Tank", "warrior"), own("Healer", "priest"), own("Seller", "merchant"), own("Loner", "mage"), own("Away", "rogue", "EUI")] },
    io: (_address: string, options: any) => {
      const on: Record<string, any> = {};
      const socket = { options, on, open: true, disconnect() { this.open = false; } };
      sockets.push(socket);
      return Object.assign(Object.create(null), { on: (event: string, fn: any) => (on[event] = fn), disconnect: () => socket.disconnect() });
    },
  };
  stop = startPurseSampler((s) => seen.push(s), 20_000);
});

afterEach(() => {
  stop();
  mock.timers.reset();
  delete host.window;
  delete host.location;
});

it("reads own fighters of the party in turn, one connection at a time", () => {
  wait(3);
  assert.deepEqual(sockets.map(secretOf), ["s-Tank"]);
  welcome(sockets[0], "Tank", 70);
  assert.equal(sockets[0].open, false);
  wait(1);
  welcome(sockets[1], "Healer", 80);
  wait(10);
  assert.deepEqual(sockets.map(secretOf), ["s-Tank", "s-Healer"]);
  wait(12);
  assert.equal(secretOf(sockets[2]), "s-Tank");
  assert.deepEqual(seen.map((s) => [s.name, s.gold]), [["Tank", 70], ["Healer", 80]]);
});

it("gives up on a silent server and waits a minute before asking again", () => {
  host.window.X.characters.length = 1;
  wait(12);
  assert.equal(sockets[0].open, false);
  wait(45);
  assert.equal(sockets.length, 1);
  wait(10);
  assert.equal(sockets.length, 2);
});

it("closes its connection when the panel closes, and opens none when nobody of ours is watched", () => {
  wait(1);
  stop();
  assert.equal(sockets[0].open, false);
  assert.equal(seen.length, 0);
  host.window.observing = { id: "Stranger", name: "Stranger" };
  stop = startPurseSampler((s) => seen.push(s), 20_000);
  wait(30);
  assert.equal(sockets.length, 1);
});

it("waits while another tab samples, and frees the lock afterwards", async () => {
  let busy = true;
  let held = 0;
  host.window.navigator = {
    locks: {
      request: async (_name: string, _options: unknown, run: (lock: unknown) => unknown) => {
        if (busy) return run(null);
        held++;
        await run({});
        held--;
      },
    },
  };
  const flush = () => new Promise<void>((resolve) => setImmediate(resolve));
  wait(1);
  await flush();
  assert.equal(sockets.length, 0);
  busy = false;
  wait(1);
  await flush();
  assert.equal(sockets.length, 1);
  assert.equal(held, 1);
  welcome(sockets[0], "Tank", 70);
  await flush();
  assert.equal(held, 0);
  assert.equal(seen.length, 1);
});

it("marks a snapshot after a bank visit, even when the visit fell between two reads", () => {
  wait(1);
  welcome(sockets[0], "Tank", 70);
  host.window.current_map = "bank";
  wait(1);
  host.window.current_map = "main";
  welcome(sockets[1], "Healer", 80);
  wait(20);
  welcome(sockets[2], "Tank", 90);
  assert.deepEqual(seen.map((s) => !!s.banked), [false, false, true]);
});

it("reads at the chosen interval", () => {
  stop();
  sockets.length = 0;
  host.window.X.characters.length = 1;
  stop = startPurseSampler((s) => seen.push(s), 300_000);
  wait(1);
  welcome(sockets[0], "Tank", 70);
  wait(298);
  assert.equal(sockets.length, 1);
  wait(3);
  assert.equal(sockets.length, 2);
});
