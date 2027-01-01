/**
 * Session kills — who gets a kill follows the server's own rule:
 * a co-op monster belongs to everyone with points on it, any other monster to
 * the player it targets, or to whoever killed it when it targets nobody.
 *
 * Everything is read from packets. The HUD tick and `window.entities` only fill
 * gaps, because both fall behind on fast kills and in hidden tabs.
 */

import {
  findEntityById,
  getEntitiesRecord,
  getObserving,
  getObservingId,
  simpleDistance,
} from "../host/al";
import type { EntityLike } from "../host/globals";
import { loadSettings, effectiveKillScope, type PartyScope } from "../lib/settings";
import {
  onDamage,
  onEntitiesSubscribe,
  onKill,
  type DamageEvent,
  type EntitiesEvent,
  type KillEvent,
} from "../sockets/hub";

/** How long a hit still counts toward kill credit. */
const HIT_MS = 60_000;
/** A monster seen this close, this recently, gets a Farm glance chip. */
const NEAR_RANGE = 400;
const NEAR_MS = 8_000;
/** Bound on remembered monsters: those that leave our sight send no death. */
const SEEN_MAX = 2_000;
/** A repeated death packet must not count again. Ids restart per server. */
const SAME_DEATH_MS = 5_000;

/** Kill chart: trailing kills/min, one point per step. */
const RATE_WINDOW_MS = 60_000;
const RATE_STEP_MS = 5_000;
const RATE_POINTS = 24;

type MonsterHits = {
  at: number;
  actors: Set<string>;
  /** Who landed the lethal hit. */
  killer?: string;
};

type SeenMonster = {
  mtype: string;
  target?: string;
  /** Packets are newer than the drawn entity, so a tick must not overwrite them. */
  fromPacket?: boolean;
  nearAt?: number;
};

type KillTiming = {
  firstAt: number;
  lastAt: number;
};

const mtypeCounts: Record<string, number> = {};
const partyKillCounts: Record<string, number> = {};
const mtypeTiming: Record<string, KillTiming> = {};
const monsters = new Map<string, SeenMonster>();
const hitsByMonster = new Map<string, MonsterHits>();
/** playerId -> party, kept after the player leaves our sight. "" = no party. */
const playerParty = new Map<string, string>();
const countedDeaths = new Map<string, number>();
/** Kill times still inside the chart. */
let killTimes: number[] = [];

let totalKills = 0;
let sessionStartedAt = 0;
let firstKillAt = 0;
/** Last damage dealt by a party we count kills for. */
let lastHitAt = 0;
let sessionId = 0;
let trackingId: string | undefined;
let trackingName = "";
let unsubs: Array<() => void> = [];

export type MtypeKillRow = {
  mtype: string;
  count: number;
  /** Session kills/min for this mtype (null before first kill / no session). */
  killsPerMinute: number | null;
  /**
   * Mean seconds between consecutive kills of this mtype (needs ≥2 kills).
   * Kill pace from timestamps — not HP-based TTK.
   */
  avgIntervalSec: number | null;
};

export type PartyKillRow = {
  party: string;
  count: number;
  killsPerMinute: number | null;
};

function soloKey(id: string, name?: string): string {
  return `solo:${name || id}`;
}

function clearRecord(rec: Record<string, number> | Record<string, KillTiming>): void {
  const keys = Object.keys(rec);
  for (let i = 0; i < keys.length; i++) delete rec[keys[i]];
}

/** Recent credited kills — Farm loot attribution for glance top-drops. */
const recentKillMtypes: Array<{ mtype: string; at: number }> = [];
const RECENT_KILL_MAX = 24;

function clearCounts(): void {
  clearRecord(mtypeCounts);
  clearRecord(partyKillCounts);
  clearRecord(mtypeTiming);
  killTimes = [];
  totalKills = 0;
  sessionStartedAt = 0;
  firstKillAt = 0;
  // An old hit would count the wait before the next fight as downtime.
  lastHitAt = 0;
  recentKillMtypes.length = 0;
}

/** Most recent credited kill mtype within `withinMs` (chest loot → mob). */
export function getRecentKillMtype(withinMs = 45_000): string | undefined {
  const now = Date.now();
  for (let i = recentKillMtypes.length - 1; i >= 0; i--) {
    const row = recentKillMtypes[i];
    if (now - row.at <= withinMs) return row.mtype;
  }
  return undefined;
}

/** Overlay seed helper — push synthetic recent kills for loot attribution. */
export function noteRecentKillMtypeForPreview(mtype: string, at = Date.now()): void {
  const w = window as { __ecuOverlayPreview?: boolean };
  if (!w.__ecuOverlayPreview || !mtype) return;
  recentKillMtypes.push({ mtype, at });
  while (recentKillMtypes.length > RECENT_KILL_MAX) recentKillMtypes.shift();
}

function noteTiming(rec: Record<string, KillTiming>, key: string, at: number): void {
  const prev = rec[key];
  if (!prev) {
    rec[key] = { firstAt: at, lastAt: at };
    return;
  }
  prev.lastAt = at;
}

function ratePerMinute(count: number, startedAt: number, now: number): number | null {
  if (!startedAt || count <= 0) return null;
  const elapsedSec = Math.max(now - startedAt, 1_000) / 1000;
  return (count / elapsedSec) * 60;
}

/** Mean inter-kill interval in seconds when ≥2 kills were timed. */
function meanIntervalSec(timing: KillTiming | undefined, count: number): number | null {
  if (!timing || count < 2) return null;
  return (timing.lastAt - timing.firstAt) / (count - 1) / 1000;
}

function ensureSession(observingId: string, name: string): void {
  if (trackingId !== observingId) {
    trackingId = observingId;
    trackingName = name || observingId;
    // Overlay Farm council seed must survive late observing swaps.
    const preview = (window as { __ecuOverlayPreview?: boolean })
      .__ecuOverlayPreview;
    if (!preview) {
      clearCounts();
      sessionId += 1;
    }
  } else if (name) {
    trackingName = name;
  }
}

function killScope(): PartyScope {
  const stored = loadSettings().killScope || "watched";
  const observingId = getObservingId();
  const hasObserver = observingId != null && observingId !== "";
  return effectiveKillScope(stored, hasObserver);
}

function partyKeyOf(id: string): string {
  // Characters use their name as id, so the id is enough for a solo key.
  return playerParty.get(id) || soloKey(id);
}

/** Party that gets the credit when `id` earned a kill; undefined = not counted. */
function creditedPartyKey(id: string): string | undefined {
  if (killScope() !== "watched") {
    return playerParty.has(id) ? partyKeyOf(id) : undefined;
  }
  if (!trackingId) return undefined;
  const ours = partyKeyOf(trackingId);
  return id === trackingId || partyKeyOf(id) === ours ? ours : undefined;
}

function noteHit(monsterId: string, actor: string, at: number, kill: boolean): void {
  let row = hitsByMonster.get(monsterId);
  if (!row || at - row.at > HIT_MS) row = { at, actors: new Set() };
  row.at = at;
  row.actors.add(actor);
  if (kill) row.killer = actor;
  // Re-insert so the map stays ordered by last hit and pruning can stop early.
  hitsByMonster.delete(monsterId);
  hitsByMonster.set(monsterId, row);
  for (const [id, old] of hitsByMonster) {
    if (at - old.at <= HIT_MS) break;
    hitsByMonster.delete(id);
  }
}

function recordDamage(ev: DamageEvent): void {
  if (!ev.target || !ev.actor) return;
  if (ev.kill || (ev.damage && ev.damage > 0)) {
    noteHit(ev.target, ev.actor, ev.at, !!ev.kill);
    if (creditedPartyKey(ev.actor)) lastHitAt = ev.at;
  }
  // Damage return: the monster hit us and was hurt by it, without a hit of ours.
  if (ev.dreturn) noteHit(ev.actor, ev.target, ev.at, false);
}

function noteMonster(id: string, row: SeenMonster): void {
  monsters.delete(id);
  monsters.set(id, row);
  if (monsters.size <= SEEN_MAX) return;
  for (const oldest of monsters.keys()) {
    monsters.delete(oldest);
    break;
  }
}

function recordEntities(ev: EntitiesEvent): void {
  for (let i = 0; i < ev.players.length; i++) {
    const p = ev.players[i];
    if (p?.id != null) playerParty.set(String(p.id), p.party ? String(p.party) : "");
  }
  for (let i = 0; i < ev.monsters.length; i++) {
    const m = ev.monsters[i];
    if (m?.id == null || typeof m.type !== "string") continue;
    const id = String(m.id);
    noteMonster(id, {
      mtype: m.type,
      target: m.target ? String(m.target) : undefined,
      fromPacket: true,
      nearAt: monsters.get(id)?.nearAt,
    });
  }
}

function killedBy(ev: KillEvent, target: string | undefined): string | undefined {
  if (ev.points) {
    const names = Object.keys(ev.points)
      .filter((name) => Number(ev.points![name]) > 0)
      .sort((a, b) => ev.points![b] - ev.points![a]);
    for (let i = 0; i < names.length; i++) {
      const key = creditedPartyKey(names[i]);
      if (key) return key;
    }
    return undefined;
  }
  if (target) return creditedPartyKey(target);

  const hits = hitsByMonster.get(ev.id);
  if (!hits || ev.at - hits.at > HIT_MS) return undefined;
  if (hits.killer) return creditedPartyKey(hits.killer);
  for (const actor of hits.actors) {
    const key = creditedPartyKey(actor);
    if (key) return key;
  }
  return undefined;
}

function handleKill(ev: KillEvent): void {
  for (const [id, at] of countedDeaths) {
    if (ev.at - at <= SAME_DEATH_MS) break;
    countedDeaths.delete(id);
  }
  if (countedDeaths.has(ev.id)) return;
  countedDeaths.set(ev.id, ev.at);

  const observingId = getObservingId();
  if (observingId) {
    ensureSession(observingId, getObserving()?.name || observingId);
  }

  const seen = monsters.get(ev.id);
  // Stock moves a dead entity to "DEAD" + id; findEntityById still matches it.
  const ent = findEntityById(ev.id);
  const isPlayer = !!ent && ent.type !== "monster";
  const target = seen ? seen.target : ent?.target ? String(ent.target) : undefined;
  const partyKey = isPlayer ? undefined : killedBy(ev, target);
  hitsByMonster.delete(ev.id);
  monsters.delete(ev.id);
  if (!partyKey) return;

  if (!sessionStartedAt) sessionStartedAt = ev.at;
  if (!firstKillAt) firstKillAt = ev.at;
  totalKills += 1;
  partyKillCounts[partyKey] = (partyKillCounts[partyKey] || 0) + 1;
  killTimes.push(ev.at);
  const oldest = ev.at - RATE_WINDOW_MS - RATE_POINTS * RATE_STEP_MS;
  while (killTimes.length && killTimes[0] < oldest) killTimes.shift();

  // Killed before its first packet reached us: a real kill of an unknown type.
  const mtype = seen?.mtype || ent?.mtype;
  if (!mtype) return;
  mtypeCounts[mtype] = (mtypeCounts[mtype] || 0) + 1;
  noteTiming(mtypeTiming, mtype, ev.at);
  recentKillMtypes.push({ mtype, at: ev.at });
  while (recentKillMtypes.length > RECENT_KILL_MAX) recentKillMtypes.shift();
}

/**
 * HUD tick: starts the session, and notes which monsters are near for the
 * glance chips. Being near never earns a kill.
 */
export function updateKillContext(entities: EntityLike[]): void {
  const observingId = getObservingId();
  const observing = getObserving();
  const now = Date.now();
  const scope = killScope();

  if (observingId && observing) {
    ensureSession(observingId, observing.name || observingId);
    // Off-screen, the observed character is in no entity list.
    playerParty.set(observingId, observing.party || "");
  }
  if (!sessionStartedAt && (scope !== "watched" || observingId)) {
    sessionStartedAt = now;
  }

  const players: EntityLike[] = [];
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    if (!ent.player || !ent.id) continue;
    players.push(ent);
    playerParty.set(String(ent.id), ent.party || "");
  }
  const viewers = scope === "watched" ? (observing ? [observing] : []) : players;

  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    if (ent.type !== "monster" || !ent.mtype || ent.id == null || ent.dead) continue;
    const id = String(ent.id);
    let row = monsters.get(id);
    if (!row) {
      row = { mtype: ent.mtype };
      noteMonster(id, row);
    }
    if (!row.fromPacket) row.target = ent.target ? String(ent.target) : undefined;

    let near = !!row.target && !!creditedPartyKey(row.target);
    for (let v = 0; v < viewers.length && !near; v++) {
      near = simpleDistance(viewers[v], ent) <= NEAR_RANGE;
    }
    if (near) row.nearAt = now;
  }
}

export function startSessionKills(): () => void {
  if (!unsubs.length) {
    unsubs = [
      onKill(handleKill),
      onDamage(recordDamage),
      onEntitiesSubscribe(recordEntities),
    ];
  }
  return () => {
    for (let i = 0; i < unsubs.length; i++) unsubs[i]();
    unsubs = [];
  };
}

export function resetKillSession(): void {
  clearCounts();
  hitsByMonster.clear();
  countedDeaths.clear();
}

export function getLastHitAt(): number {
  return lastHitAt;
}

/** Changes when another character is observed and the counts start over. */
export function getKillSessionId(): number {
  return sessionId;
}

/** Kills/min over the trailing minute, oldest first — only what was counted. */
export function getKillRateSeries(): number[] {
  if (!sessionStartedAt) return [];
  const now = Date.now();
  const out: number[] = [];
  let from = 0;
  let to = 0;
  for (let i = RATE_POINTS - 1; i >= 0; i--) {
    const at = now - i * RATE_STEP_MS;
    const span = Math.min(RATE_WINDOW_MS, at - sessionStartedAt);
    if (span < RATE_STEP_MS) continue;
    while (to < killTimes.length && killTimes[to] <= at) to++;
    while (from < to && killTimes[from] <= at - RATE_WINDOW_MS) from++;
    out.push(((to - from) / span) * 60_000);
  }
  return out;
}

/**
 * Overlay-only: populate kill rows + nearby proximity for Farm council shots.
 * No-op unless `window.__ecuOverlayPreview`.
 */
export function seedSessionKillsForPreview(opts?: {
  startedAgoMs?: number;
  rows?: Array<{ mtype: string; count: number; avgIntervalSec?: number }>;
  nearby?: string[];
}): void {
  const w = window as { __ecuOverlayPreview?: boolean };
  if (!w.__ecuOverlayPreview) return;
  const now = Date.now();
  const startedAgo = opts?.startedAgoMs ?? 12 * 60_000;
  clearCounts();
  hitsByMonster.clear();
  monsters.clear();
  sessionStartedAt = now - startedAgo;
  firstKillAt = sessionStartedAt;
  const obs = getObserving();
  const obsId = getObservingId();
  if (obsId) {
    trackingId = obsId;
    trackingName = obs?.name || obsId;
  }
  const partyKey = obsId ? partyKeyOf(obsId) : "solo:preview";
  const liveMtypes: string[] = [];
  const seenLive = new Set<string>();
  const ents = Object.values(getEntitiesRecord());
  for (let i = 0; i < ents.length; i++) {
    const ent = ents[i];
    if (!ent || ent.player || !ent.mtype) continue;
    const mt = String(ent.mtype);
    if (seenLive.has(mt)) continue;
    seenLive.add(mt);
    liveMtypes.push(mt);
    if (liveMtypes.length >= 6) break;
  }
  const fallbackRows = [
    { mtype: "a1", count: 148, avgIntervalSec: 4.2 },
    { mtype: "bat", count: 61, avgIntervalSec: 9.5 },
    { mtype: "skeletor", count: 22, avgIntervalSec: 28 },
    { mtype: "fvampire", count: 7, avgIntervalSec: 95 },
    { mtype: "boar", count: 3, avgIntervalSec: 180 },
  ];
  const demoCounts = [148, 61, 22, 14, 7, 3];
  const demoAvg = [4.2, 9.5, 18, 28, 55, 95];
  const rows =
    opts?.rows ||
    (liveMtypes.length
      ? liveMtypes.map((mtype, i) => ({
          mtype,
          count: demoCounts[i] || 5,
          avgIntervalSec: demoAvg[i] || 40,
        }))
      : fallbackRows);
  let total = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    mtypeCounts[row.mtype] = row.count;
    total += row.count;
    const span =
      row.count > 1 && row.avgIntervalSec != null
        ? row.avgIntervalSec * (row.count - 1) * 1000
        : Math.max(startedAgo * 0.6, 30_000);
    mtypeTiming[row.mtype] = {
      firstAt: sessionStartedAt + i * 2_000,
      lastAt: sessionStartedAt + span,
    };
  }
  totalKills = total;
  partyKillCounts[partyKey] = total;
  // Overlay shots have no packets: lay the demo kills out over the chart.
  for (let t = now - 180_000; t < now; t += (2_400 + ((t / 1000) % 7) * 220)) {
    killTimes.push(t);
  }
  const nearby =
    opts?.nearby ||
    rows.slice(0, Math.min(5, rows.length)).map((r) => r.mtype);
  for (let i = 0; i < nearby.length; i++) {
    const mtype = nearby[i];
    monsters.set(`ecu-farm-near-${mtype}`, { mtype, nearAt: now - i * 400 });
  }
}

/** Nearby monster types, newest proximity first — Farm glance chips. */
export function getNearbyMtypes(max = 12): string[] {
  const now = Date.now();
  const scored: Array<{ mtype: string; nearAt: number }> = [];
  const seen = new Set<string>();
  const entries = Array.from(monsters.entries());
  for (let i = 0; i < entries.length; i++) {
    const row = entries[i][1];
    if (!row.mtype || row.nearAt == null) continue;
    if (now - row.nearAt > NEAR_MS) continue;
    if (seen.has(row.mtype)) continue;
    seen.add(row.mtype);
    scored.push({ mtype: row.mtype, nearAt: row.nearAt });
  }
  scored.sort((a, b) => b.nearAt - a.nearAt);
  const out: string[] = [];
  const n = Math.min(max, scored.length);
  for (let i = 0; i < n; i++) out.push(scored[i].mtype);
  return out;
}

export function getStats(): {
  total: number;
  byMtype: MtypeKillRow[];
  byParty: PartyKillRow[];
  trackingId?: string;
  trackingName: string;
  sessionStartedAt: number;
  firstKillAt: number;
  killsPerMinute: number | null;
  killsPerHour: number | null;
  killsPerDay: number | null;
  active: boolean;
  scope: PartyScope;
} {
  const now = Date.now();
  const byMtype: MtypeKillRow[] = [];
  const keys = Object.keys(mtypeCounts);
  for (let i = 0; i < keys.length; i++) {
    const mtype = keys[i];
    const count = mtypeCounts[mtype];
    byMtype.push({
      mtype,
      count,
      killsPerMinute: ratePerMinute(count, sessionStartedAt, now),
      avgIntervalSec: meanIntervalSec(mtypeTiming[mtype], count),
    });
  }
  byMtype.sort((a, b) => b.count - a.count);

  const byParty: PartyKillRow[] = [];
  const pkeys = Object.keys(partyKillCounts);
  for (let i = 0; i < pkeys.length; i++) {
    const party = pkeys[i];
    const count = partyKillCounts[party];
    byParty.push({
      party,
      count,
      killsPerMinute: ratePerMinute(count, sessionStartedAt, now),
    });
  }
  byParty.sort((a, b) => b.count - a.count);

  const scope = killScope();
  const observingId = getObservingId();
  const hasObserver = observingId != null && observingId !== "";
  const active = scope !== "watched" || hasObserver;

  let killsPerMinute: number | null = null;
  let killsPerHour: number | null = null;
  let killsPerDay: number | null = null;
  if (sessionStartedAt) {
    const elapsedSec = Math.max(now - sessionStartedAt, 1_000) / 1000;
    const perSec = totalKills / elapsedSec;
    killsPerMinute = perSec * 60;
    killsPerHour = perSec * 3600;
    killsPerDay = perSec * 86400;
  }

  return {
    total: totalKills,
    byMtype,
    byParty,
    trackingId: observingId || trackingId,
    trackingName: getObserving()?.name || trackingName,
    sessionStartedAt,
    firstKillAt,
    killsPerMinute,
    killsPerHour,
    killsPerDay,
    active,
    scope,
  };
}
