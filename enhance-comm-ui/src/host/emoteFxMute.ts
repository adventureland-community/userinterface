/**
 * Viewer-side mute for stock cosmetic emotes.
 * Wraps window.play_cosmetic_emote so Settings can filter by Off/Own/On.
 */

import { getCharacter, getObserving } from "./al";
import {
  emotePlayerMatchesSelf,
  shouldPlayCosmeticEmote,
} from "../lib/emoteFxPrefs";
import { getEmoteFxPrefs } from "../lib/emoteFxSettings";

type EmotePlayer = {
  id?: unknown;
  name?: unknown;
};

type PlayCosmeticEmoteFn = (
  player: EmotePlayer,
  name: string,
  target?: EmotePlayer | null,
  data?: unknown,
) => void;

type EmoteHost = Window & {
  play_cosmetic_emote?: PlayCosmeticEmoteFn;
  __ecuEmoteFxMuteInstalled?: boolean;
  __ecuPlayCosmeticEmoteStock?: PlayCosmeticEmoteFn;
};

let installed = false;
let stockFn: PlayCosmeticEmoteFn | null = null;
let pollId: number | null = null;
let reassertId: number | null = null;

function host(): EmoteHost {
  return window as EmoteHost;
}

export function isOwnEmotePlayer(player: EmotePlayer | null | undefined): boolean {
  return emotePlayerMatchesSelf(player, getObserving() || getCharacter());
}

/**
 * Settings preview — always plays on watched/self via stock, bypassing mute.
 * Returns false when there is no subject or stock emote player.
 */
export function previewCosmeticEmote(emoteId: string): boolean {
  const id = typeof emoteId === "string" ? emoteId.trim() : "";
  if (!id) return false;
  const stock = stockFn || host().__ecuPlayCosmeticEmoteStock;
  const player = getObserving() || getCharacter();
  if (typeof stock !== "function" || !player) return false;
  try {
    stock(player, id, null, {});
    return true;
  } catch {
    return false;
  }
}

function wrappedPlayCosmeticEmote(
  player: EmotePlayer,
  name: string,
  target?: EmotePlayer | null,
  data?: unknown,
): void {
  const stock = stockFn;
  if (!stock) return;
  const emoteId = typeof name === "string" ? name : String(name || "");
  const prefs = getEmoteFxPrefs();
  if (
    !shouldPlayCosmeticEmote(prefs, {
      emoteId,
      isOwn: isOwnEmotePlayer(player),
    })
  ) {
    return;
  }
  stock(player, name, target, data);
}

function isOurWrap(fn: unknown): boolean {
  return fn === wrappedPlayCosmeticEmote;
}

function tryBind(): boolean {
  const w = host();
  const current = w.play_cosmetic_emote;
  if (typeof current !== "function") return false;
  if (isOurWrap(current)) {
    stockFn = w.__ecuPlayCosmeticEmoteStock || stockFn;
    return true;
  }
  stockFn = current;
  w.__ecuPlayCosmeticEmoteStock = current;
  w.play_cosmetic_emote = wrappedPlayCosmeticEmote;
  return true;
}

function reassertWrap(): void {
  const w = host();
  if (typeof w.play_cosmetic_emote !== "function") return;
  if (!isOurWrap(w.play_cosmetic_emote)) tryBind();
}

/**
 * Install once: wrap stock play_cosmetic_emote when it appears.
 */
export function installEmoteFxMute(): void {
  if (installed) return;
  installed = true;
  const w = host();
  w.__ecuEmoteFxMuteInstalled = true;

  if (tryBind()) return;

  const started = Date.now();
  pollId = window.setInterval(() => {
    if (tryBind() || Date.now() - started > 60000) {
      if (pollId != null) {
        window.clearInterval(pollId);
        pollId = null;
      }
    }
  }, 250);

  reassertId = window.setInterval(reassertWrap, 5000);
}

/** Test / harness reset. */
export function __resetEmoteFxMuteForTests(): void {
  const w = host();
  if (isOurWrap(w.play_cosmetic_emote) && stockFn) {
    w.play_cosmetic_emote = stockFn;
  }
  stockFn = null;
  delete w.__ecuPlayCosmeticEmoteStock;
  delete w.__ecuEmoteFxMuteInstalled;
  if (pollId != null) {
    window.clearInterval(pollId);
    pollId = null;
  }
  if (reassertId != null) {
    window.clearInterval(reassertId);
    reassertId = null;
  }
  installed = false;
}
