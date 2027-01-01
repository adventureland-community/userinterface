/**
 * Farm session — gold + loot on top of session kills.
 * Kill attribution stays in sessionKills. Gold and loot are what our fighters' purses and bags gain
 * between two snapshots (host/purseSampler): viewers get no message when a chest is opened.
 */

import type { PurseSnapshot } from "../host/purseSampler";
import {
  getKillSessionId,
  getLastHitAt,
  getNearbyMtypes,
  getRecentKillMtype,
  getStats as getKillStats,
  noteRecentKillMtypeForPreview,
  resetKillSession,
  seedSessionKillsForPreview,
  startSessionKills,
  updateKillContext,
  type MtypeKillRow,
} from "./sessionKills";

const GOLD_SERIES_MAX = 24;
const GOLD_SERIES_MS = 20_000;
/** Older snapshots only set a new starting point. Grows with the read interval. */
const PURSE_GAP_MS = 180_000;
/** One fighter's loss and another's gain this close together can be one transfer. Grows too. */
const TRANSFER_MS = 60_000;

type FarmLoot = {
  items: Array<{ name: string; q: number; level?: number }>;
  at: number;
  /** Pins attribution (preview seed); else the most recent kill. */
  fromMtype?: string;
};

type Purse = {
  at: number;
  gold: number;
  counts: Record<string, number>;
  /** Time this character's gains were measured over. */
  measuredMs: number;
  /** Gold/min in the last interval. */
  rate: number;
  banked?: boolean;
  /** Last booked interval, taken back if it turns out to be a transfer. */
  booked?: { at: number; gold: number; ms: number };
  /** Last time gold left this purse. */
  lost?: { at: number; gold: number };
};

export type FarmLootRow = {
  name: string;
  q: number;
  level?: number;
  /** Session items/min. */
  perMin: number | null;
  firstAt: number;
  lastAt: number;
};

/** Top session drop attributed to an mtype (glance chip item). */
export type FarmMtypeDrop = {
  name: string;
  q: number;
  level?: number;
  perMin: number | null;
};

export type FarmStats = ReturnType<typeof getKillStats> & {
  goldGained: number;
  goldPerMinute: number | null;
  goldPerHour: number | null;
  goldPerKill: number | null;
  goldSeries: number[];
  loot: FarmLootRow[];
  lootPerMinute: number | null;
  nearbyMtypes: string[];
  downtimePct: number | null;
  /** Top drop per mtype for glance chips (kill→chest attribution). */
  topDropByMtype: Record<string, FarmMtypeDrop>;
};

type LootBucket = {
  q: number;
  level?: number;
  firstAt: number;
  lastAt: number;
};

let goldGained = 0;
let purses: Record<string, Purse> = {};
let goldSeriesAt = 0;
/** Rolling gold/min samples for sparkline. */
let goldSeries: number[] = [];
let lootByName: Record<string, LootBucket> = {};
/** Chest items attributed to a kill mtype (glance portrait+item). */
let lootByMtype: Record<string, Record<string, LootBucket>> = {};
let lootStartedAt = 0;
let combatAt = 0;
let idleMs = 0;
let lastTickAt = 0;
let lastKillTotal = 0;
let killSessionId = 0;

function clearFarm(): void {
  goldGained = 0;
  purses = {};
  goldSeriesAt = 0;
  goldSeries = [];
  lootByName = {};
  lootByMtype = {};
  lootStartedAt = 0;
  idleMs = 0;
  lastTickAt = 0;
  combatAt = 0;
  lastKillTotal = 0;
}

function bumpLootBucket(
  bag: Record<string, LootBucket>,
  name: string,
  q: number,
  level: number | undefined,
  at: number,
): void {
  const prev = bag[name];
  if (!prev) {
    bag[name] = { q, level, firstAt: at, lastAt: at };
    return;
  }
  prev.q += q;
  prev.lastAt = at;
  if (level != null) prev.level = level;
}

/** Bag and worn items by name, so a gear swap changes nothing. Potions are supplies, not loot. */
function countItems(snapshot: PurseSnapshot): Record<string, number> {
  const defs = (window as any).G?.items || {};
  const counts: Record<string, number> = {};
  const all = [...snapshot.items, ...Object.values(snapshot.slots)] as any[];
  for (const it of all) {
    if (!it?.name || defs[it.name]?.type === "pot") continue;
    counts[it.name] = (counts[it.name] || 0) + (it.q || 1);
  }
  return counts;
}

/**
 * A gain close to what the other fighter lost, with slack for what both farmed or spent meanwhile.
 * A far larger gain is farming next to someone who bought potions.
 */
function looksLikeTransfer(
  lost: { at: number; gold: number },
  gain: { at: number; gold: number },
  everyMs: number,
): boolean {
  return (
    Math.abs(gain.at - lost.at) <= Math.max(TRANSFER_MS, 1.5 * everyMs) &&
    gain.gold >= lost.gold * 0.9 &&
    gain.gold <= lost.gold * 2
  );
}

/** The sender can be read after the receiver, whose gain is then already booked. */
function takeBackTransfer(
  sender: string,
  lost: { at: number; gold: number },
  everyMs: number,
): boolean {
  for (const name in purses) {
    const purse = purses[name];
    if (name === sender || !purse.booked) continue;
    if (!looksLikeTransfer(lost, purse.booked, everyMs)) continue;
    goldGained -= purse.booked.gold;
    purse.measuredMs -= purse.booked.ms;
    purse.rate = 0;
    if (goldSeriesAt >= purse.booked.at) goldSeries = goldSeries.slice(0, -1);
    purse.booked = undefined;
    return true;
  }
  return false;
}

/** True when another own fighter just lost what this one gained. */
function receivedTransfer(
  receiver: string,
  gain: { at: number; gold: number },
  everyMs: number,
): boolean {
  for (const name in purses) {
    const purse = purses[name];
    if (name === receiver || !purse.lost) continue;
    if (!looksLikeTransfer(purse.lost, gain, everyMs)) continue;
    purse.lost = undefined;
    return true;
  }
  return false;
}

/** Book what a fighter gained since its previous snapshot. */
export function recordPurse(snapshot: PurseSnapshot): void {
  const { name, gold, at, everyMs = GOLD_SERIES_MS } = snapshot;
  const counts = countItems(snapshot);
  const prev = purses[name];
  const next: Purse = {
    at,
    gold,
    counts,
    measuredMs: prev?.measuredMs || 0,
    rate: prev?.rate || 0,
    banked: snapshot.banked,
    lost: prev?.lost,
  };
  purses[name] = next;
  // Gold sent away or spent hides what came in, so that interval counts for nothing, time included.
  if (!prev || at <= prev.at || at - prev.at > Math.max(PURSE_GAP_MS, 2.5 * everyMs)) return;
  // The same goes for the bank: a withdrawal is not income.
  if (snapshot.banked || prev.banked) return;
  if (gold < prev.gold) {
    const lost = { at, gold: prev.gold - gold };
    if (!takeBackTransfer(name, lost, everyMs)) next.lost = lost;
    return;
  }
  const ms = at - prev.at;
  const gain = { at, gold: gold - prev.gold, ms };
  if (receivedTransfer(name, gain, everyMs)) return;
  next.booked = gain;
  goldGained += gain.gold;
  next.measuredMs += ms;
  next.rate = ((gold - prev.gold) / ms) * 60_000;

  const items: FarmLoot["items"] = [];
  for (const item in counts) {
    const q = counts[item] - (prev.counts[item] || 0);
    if (q > 0) items.push({ name: item, q });
  }
  if (items.length) ingestFarmLoot({ items, at });

  if (at - goldSeriesAt < GOLD_SERIES_MS) return;
  let rate = 0;
  for (const other in purses) {
    if (at - purses[other].at > 3 * Math.max(GOLD_SERIES_MS, everyMs)) continue;
    if (!purses[other].measuredMs) return; // A sum without this fighter would start too low.
    rate += purses[other].rate;
  }
  goldSeriesAt = at;
  goldSeries = goldSeries.concat([rate]).slice(-GOLD_SERIES_MAX);
}

/** Items gained, with the monster they most likely came from. */
export function ingestFarmLoot(
  ev: FarmLoot,
): void {
  if (!lootStartedAt) lootStartedAt = ev.at;
  const mtype = ev.fromMtype || getRecentKillMtype();
  for (let i = 0; i < ev.items.length; i++) {
    const it = ev.items[i];
    bumpLootBucket(lootByName, it.name, it.q, it.level, ev.at);
    if (mtype) {
      if (!lootByMtype[mtype]) lootByMtype[mtype] = {};
      bumpLootBucket(lootByMtype[mtype], it.name, it.q, it.level, ev.at);
    }
  }
}

function topDropFromBag(
  bag: Record<string, LootBucket> | undefined,
  measuredMs: number,
): FarmMtypeDrop | undefined {
  if (!bag) return undefined;
  const names = Object.keys(bag);
  if (!names.length) return undefined;
  let bestName = names[0];
  let best = bag[bestName];
  for (let i = 1; i < names.length; i++) {
    const name = names[i];
    const row = bag[name];
    if (row.q > best.q) {
      bestName = name;
      best = row;
    }
  }
  return {
    name: bestName,
    q: best.q,
    level: best.level,
    perMin: measuredMs ? (best.q / measuredMs) * 60_000 : null,
  };
}

export function updateFarmContext(
  entities: Parameters<typeof updateKillContext>[0],
): void {
  const now = Date.now();
  updateKillContext(entities);
  if (getKillSessionId() !== killSessionId) {
    // Another character: its purse and loot are not this session's.
    killSessionId = getKillSessionId();
    clearFarm();
  }
  // Hits count too: a pack can take longer than the idle limit to die.
  combatAt = Math.max(combatAt, getLastHitAt());
  const kills = getKillStats().total;
  if (kills > lastKillTotal) {
    combatAt = now;
    lastKillTotal = kills;
  }
  if (lastTickAt) {
    const gap = now - lastTickAt;
    if (combatAt && now - combatAt > 8_000) {
      idleMs += gap;
    }
  }
  lastTickAt = now;
}

export function startFarmSession(): () => void {
  return startSessionKills();
}

export function resetFarmSession(): void {
  resetKillSession();
  clearFarm();
}

export function getFarmStats(): FarmStats {
  const kills = getKillStats();
  const now = Date.now();
  const started = kills.sessionStartedAt || lootStartedAt;
  let measuredMs = 0;
  for (const name in purses) {
    measuredMs = Math.max(measuredMs, purses[name].measuredMs);
  }
  const goldPerMinute = measuredMs ? (goldGained / measuredMs) * 60_000 : null;
  const goldPerHour = goldPerMinute != null ? goldPerMinute * 60 : null;

  const loot: FarmLootRow[] = [];
  const names = Object.keys(lootByName);
  let lootTotal = 0;
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const row = lootByName[name];
    lootTotal += row.q;
    loot.push({
      name,
      q: row.q,
      level: row.level,
      perMin: measuredMs ? (row.q / measuredMs) * 60_000 : null,
      firstAt: row.firstAt,
      lastAt: row.lastAt,
    });
  }
  loot.sort((a, b) => b.q - a.q);

  const lootPerMinute = measuredMs ? (lootTotal / measuredMs) * 60_000 : null;

  const goldPerKill =
    goldPerMinute && kills.killsPerMinute
      ? goldPerMinute / kills.killsPerMinute
      : null;

  let downtimePct: number | null = null;
  // Idle time only accrues once fighting has begun, so measure from there too.
  const fighting = kills.firstKillAt || lootStartedAt;
  if (fighting && lastTickAt) {
    const span = Math.max(lastTickAt - fighting, 1);
    downtimePct = Math.max(0, Math.min(100, Math.round((idleMs / span) * 100)));
  }

  // Prefer nearby types that also have kill rows, then other nearby, then top kills.
  const nearby = getNearbyMtypes(12);
  const byMap: Record<string, MtypeKillRow> = {};
  for (let i = 0; i < kills.byMtype.length; i++) {
    byMap[kills.byMtype[i].mtype] = kills.byMtype[i];
  }
  const nearbyOrdered: string[] = [];
  const pushed = new Set<string>();
  for (let i = 0; i < nearby.length; i++) {
    const mt = nearby[i];
    if (!byMap[mt] || pushed.has(mt)) continue;
    nearbyOrdered.push(mt);
    pushed.add(mt);
  }
  for (let i = 0; i < nearby.length; i++) {
    const mt = nearby[i];
    if (pushed.has(mt)) continue;
    nearbyOrdered.push(mt);
    pushed.add(mt);
  }
  if (!nearbyOrdered.length) {
    for (let i = 0; i < Math.min(4, kills.byMtype.length); i++) {
      nearbyOrdered.push(kills.byMtype[i].mtype);
    }
  }

  const topDropByMtype: Record<string, FarmMtypeDrop> = {};
  const mtypes = Object.keys(lootByMtype);
  for (let i = 0; i < mtypes.length; i++) {
    const mt = mtypes[i];
    const top = topDropFromBag(lootByMtype[mt], measuredMs);
    if (top) topDropByMtype[mt] = top;
  }

  return {
    ...kills,
    goldGained,
    goldPerMinute,
    goldPerHour,
    goldPerKill,
    goldSeries: goldSeries.slice(),
    loot,
    lootPerMinute,
    nearbyMtypes: nearbyOrdered,
    downtimePct,
    topDropByMtype,
  };
}

export function farmMtypeRow(
  stats: FarmStats,
  mtype: string,
): MtypeKillRow | undefined {
  for (let i = 0; i < stats.byMtype.length; i++) {
    if (stats.byMtype[i].mtype === mtype) return stats.byMtype[i];
  }
  return undefined;
}

/** Top chest drop attributed to this mtype (glance chip item). */
export function farmTopDrop(
  stats: FarmStats,
  mtype: string,
): FarmMtypeDrop | undefined {
  return stats.topDropByMtype[mtype];
}

/**
 * Overlay-only demo session for Farm council / polish shots.
 * No-op unless `window.__ecuOverlayPreview`.
 */
export function seedFarmPreviewDemo(): void {
  const w = window as Window & { __ecuOverlayPreview?: boolean };
  if (!w.__ecuOverlayPreview) return;
  clearFarm();
  seedSessionKillsForPreview();
  const now = Date.now();
  lootStartedAt = now - 11 * 60_000;
  goldGained = 32_840;
  purses = {
    preview: { at: now, gold: 0, counts: {}, measuredMs: 12 * 60_000, rate: 0 },
  };
  goldSeries = [
    1200, 1450, 1380, 1620, 1710, 1550, 1680, 1820, 1740, 1900, 1860, 2010,
  ];
  combatAt = now - 3_000;
  lastTickAt = now;
  const kills = getKillStats();
  lastKillTotal = kills.total;
  idleMs = 95_000;
  // Per-mtype drops so glance chips show portrait + rate + item (prototype).
  const dropPairs = [
    { name: "seashell", q: 41 },
    { name: "hpot0", q: 28 },
    { name: "mpot0", q: 19 },
    { name: "gem0", q: 3 },
    { name: "shadowstone", q: 2 },
    { name: "intearring", q: 1 },
  ];
  for (let i = 0; i < kills.byMtype.length && i < dropPairs.length; i++) {
    const mt = kills.byMtype[i].mtype;
    noteRecentKillMtypeForPreview(mt, now - 30_000 - i * 1000);
    ingestFarmLoot({
      at: now - 90_000 + i * 1000,
      fromMtype: mt,
      items: [dropPairs[i]],
    });
  }
  // Extra unattributed session loot still shows on Details · Loot.
  if (kills.byMtype.length < dropPairs.length) {
    ingestFarmLoot({
      at: now - 80_000,
      items: dropPairs.slice(kills.byMtype.length),
    });
  }
}

/** Install overlay seed hook used by council capture scripts. */
export function installFarmPreviewSeedHook(): void {
  const w = window as Window & {
    __ecuOverlayPreview?: boolean;
    __ecuSeedFarmPreview?: () => void;
  };
  if (!w.__ecuOverlayPreview) return;
  w.__ecuSeedFarmPreview = () => {
    seedFarmPreviewDemo();
  };
  seedFarmPreviewDemo();
}
