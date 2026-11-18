import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_EMOTE_FX_PREFS,
  emotePlayerMatchesSelf,
  listEmoteFxCatalog,
  normalizeEmoteFxPrefs,
  resolveEmoteVisMode,
  shouldPlayCosmeticEmote,
} from "../src/lib/emoteFxPrefs";

describe("emoteFxPrefs", () => {
  it("defaults to On for everyone", () => {
    const prefs = normalizeEmoteFxPrefs(undefined);
    assert.equal(prefs.mode, "on");
    assert.deepEqual(prefs.byId, {});
  });

  it("migrates legacy checkbox prefs", () => {
    const ownOnly = normalizeEmoteFxPrefs({
      enabled: true,
      showOwn: true,
      showOthers: false,
      muted: { fart: true },
    });
    assert.equal(ownOnly.mode, "own");
    assert.deepEqual(ownOnly.byId, { fart: "off" });

    const off = normalizeEmoteFxPrefs({
      enabled: false,
      showOwn: true,
      showOthers: true,
      muted: {},
    });
    assert.equal(off.mode, "off");
  });

  it("resolves per-emote overrides", () => {
    const prefs = normalizeEmoteFxPrefs({
      mode: "on",
      byId: { fart: "own", jump: "off" },
    });
    assert.equal(resolveEmoteVisMode(prefs, "wiggle"), "on");
    assert.equal(resolveEmoteVisMode(prefs, "fart"), "own");
    assert.equal(resolveEmoteVisMode(prefs, "jump"), "off");
  });

  it("shouldPlayCosmeticEmote respects Off / Own / On", () => {
    const base = { ...DEFAULT_EMOTE_FX_PREFS, byId: {} as Record<string, never> };
    assert.equal(
      shouldPlayCosmeticEmote(
        { ...base, mode: "on" },
        { emoteId: "fart", isOwn: false },
      ),
      true,
    );
    assert.equal(
      shouldPlayCosmeticEmote(
        { ...base, mode: "own" },
        { emoteId: "fart", isOwn: false },
      ),
      false,
    );
    assert.equal(
      shouldPlayCosmeticEmote(
        { ...base, mode: "own" },
        { emoteId: "fart", isOwn: true },
      ),
      true,
    );
    assert.equal(
      shouldPlayCosmeticEmote(
        { ...base, mode: "off" },
        { emoteId: "fart", isOwn: true },
      ),
      false,
    );
    assert.equal(
      shouldPlayCosmeticEmote(
        { mode: "on", byId: { fart: "off" } },
        { emoteId: "fart", isOwn: true },
      ),
      false,
    );
    assert.equal(
      shouldPlayCosmeticEmote(
        { mode: "off", byId: { jump: "on" } },
        { emoteId: "jump", isOwn: false },
      ),
      true,
    );
  });

  it("listEmoteFxCatalog merges G.skills emotes after the static catalog", () => {
    const list = listEmoteFxCatalog({
      skills: {
        fart: { name: "Fart", emote: "fart", skin: "emote_fart" },
        makeawish: { name: "Make a Wish", emote: "makeawish", skin: "wish" },
        attack: { name: "Attack" },
      },
    });
    const ids = list.map((row) => row.id);
    assert.ok(ids.includes("fart"));
    assert.ok(ids.includes("makeawish"));
    assert.ok(!ids.includes("attack"));
    const wish = list.find((row) => row.id === "makeawish");
    assert.equal(wish && wish.label, "Make a Wish");
    assert.equal(wish && wish.skin, "wish");
  });
});

describe("emotePlayerMatchesSelf", () => {
  it("matches by id or name", () => {
    const self = { id: "a1", name: "Alice" };
    assert.equal(emotePlayerMatchesSelf({ id: "a1", name: "Alice" }, self), true);
    assert.equal(emotePlayerMatchesSelf({ id: "x", name: "Alice" }, self), true);
    assert.equal(emotePlayerMatchesSelf({ id: "b2", name: "Bob" }, self), false);
    assert.equal(emotePlayerMatchesSelf({ id: "a1" }, null), false);
  });
});
