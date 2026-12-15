/**
 * Craft / exchange / dismantle station access — computer OR sell_dist (400).
 * Mirrors adventureland_mongodb server checks (B.sell_dist, player.computer).
 */

import { getG, getObserving, simpleDistance } from "../host/al";
import type { EntityLike, GLike } from "../host/globals";

/** Server `B.sell_dist` for craft / exchange / dismantle / shops. */
export const STATION_SELL_DIST = 400;

export type StationCoords = {
  map: string;
  x: number;
  y: number;
  id?: string;
};

export type StationAccess = {
  ok: boolean;
  /** True when bag holds computer / supercomputer. */
  hasComputer: boolean;
  /** True when on the station map and within sell_dist. */
  inRange: boolean;
  /** True when currently in a bank map (server rejects upgrade/compound with cant_in_bank). */
  inBank?: boolean;
  station: StationCoords | null;
  /** Human reason when !ok. */
  reason?: string;
};

export function isBankMap(map: unknown): boolean {
  const m = map != null ? String(map) : "";
  return m === "bank" || m === "bank_b" || m === "bank_u";
}

const COMPUTER_NAMES: Record<string, true> = {
  computer: true,
  supercomputer: true,
};

function liveObservingItems(): Array<{ name?: string } | null | undefined> | null {
  if (typeof window === "undefined") return null;
  const obs = window.observing;
  if (!obs || !Array.isArray(obs.items)) return null;
  return obs.items;
}

/** Observed bag holds a computer (server sets player.computer from these). */
export function observingHasComputer(
  items?: Array<{ name?: string } | null | undefined> | null,
): boolean {
  const bag = items || liveObservingItems();
  if (!bag) return false;
  for (let i = 0; i < bag.length; i++) {
    const it = bag[i];
    if (it && it.name && COMPUTER_NAMES[String(it.name)]) return true;
  }
  return false;
}

/**
 * Client equivalent of server `get_npc_coords(id)` — first `G.maps[*].ref[id]`.
 */
export function findNpcCoords(
  npcId: string,
  G?: GLike | null,
): StationCoords | null {
  const g = G || getG();
  const id = String(npcId || "").trim();
  if (!g || !g.maps || !id) return null;
  const mapNames = Object.keys(g.maps);
  for (let i = 0; i < mapNames.length; i++) {
    const mapName = mapNames[i];
    const map = g.maps[mapName];
    const ref = map && (map as { ref?: Record<string, any> }).ref;
    if (!ref || !ref[id]) continue;
    const c = ref[id];
    const x = Number(c.x);
    const y = Number(c.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    return {
      map: String(c.map || mapName),
      x,
      y,
      id: String(c.id || id),
    };
  }
  return null;
}

/** Exchange shrine: item.quest → G.quests[quest], else G.maps.main.exchange. */
export function exchangeStationForItem(
  itemName: string,
  G?: GLike | null,
): StationCoords | null {
  const g = G || getG();
  if (!g) return null;
  const def = g.items && g.items[itemName];
  const quest = def && def.quest != null ? String(def.quest) : "";
  if (quest) {
    const quests = (g as GLike & { quests?: Record<string, any> }).quests;
    const q = quests && quests[quest];
    if (q && Number.isFinite(Number(q.x)) && Number.isFinite(Number(q.y))) {
      return {
        map: String(q.map || q.in || "main"),
        x: Number(q.x),
        y: Number(q.y),
        id: String(q.id || quest),
      };
    }
    const byNpc = findNpcCoords(quest, g);
    if (byNpc) return byNpc;
  }
  const main = g.maps && g.maps.main;
  const exch = main && (main as { exchange?: any }).exchange;
  if (exch && Number.isFinite(Number(exch.x)) && Number.isFinite(Number(exch.y))) {
    return {
      map: String(exch.map || "main"),
      x: Number(exch.x),
      y: Number(exch.y),
      id: String(exch.id || "exchange"),
    };
  }
  return findNpcCoords("exchange", g);
}

/** Craft station: recipe.quest NPC, else craftsman. */
export function craftStationForRecipe(
  outputName: string,
  G?: GLike | null,
): StationCoords | null {
  const g = G || getG();
  if (!g) return null;
  const craftMap = (g as GLike & { craft?: Record<string, any> }).craft;
  const recipe = craftMap && craftMap[outputName];
  const quest = recipe && recipe.quest != null ? String(recipe.quest) : "";
  if (quest) {
    const byNpc = findNpcCoords(quest, g);
    if (byNpc) return byNpc;
  }
  return findNpcCoords("craftsman", g);
}

/** Dismantle always uses craftsman (server: G.maps.main.ref.craftsman). */
export function dismantleStation(G?: GLike | null): StationCoords | null {
  return findNpcCoords("craftsman", G || getG());
}

/** Map shrine coords from `G.maps.main.upgrade` / `.compound` (newupgrade NPC). */
function mainShrineCoords(
  kind: "upgrade" | "compound",
  G?: GLike | null,
): StationCoords | null {
  const g = G || getG();
  const main = g && g.maps && g.maps.main;
  const shrine = main && (main as Record<string, any>)[kind];
  if (shrine && Number.isFinite(Number(shrine.x)) && Number.isFinite(Number(shrine.y))) {
    return {
      map: String(shrine.map || "main"),
      x: Number(shrine.x),
      y: Number(shrine.y),
      id: String(shrine.id || kind),
    };
  }
  // Fallback: NPC id often matches shrine role.
  return findNpcCoords(kind, g);
}

export function upgradeStation(G?: GLike | null): StationCoords | null {
  return mainShrineCoords("upgrade", G);
}

export function compoundStation(G?: GLike | null): StationCoords | null {
  return mainShrineCoords("compound", G);
}

/** Classic dump shops — used only as a stable tie-break / no-entity fallback. */
const VENDOR_SELL_PREF = [
  "basics",
  "scrolls",
  "fancypots",
  "pots",
  "wbartender",
  "tbartender",
];

function vendorSellPrefRank(id: string | undefined): number {
  if (!id) return 999;
  const i = VENDOR_SELL_PREF.indexOf(id);
  return i >= 0 ? i : 100;
}

/**
 * True when `G.npcs[id]` is a gold shop (`role === "merchant"` with stock).
 * Mirrors process_game_data’s `map.merchants` rule — not citizens (Angel),
 * token shops, or empty stubs like armors.
 */
export function isGoldMerchantNpc(
  npc: { role?: string; items?: Array<string | null> } | null | undefined,
): boolean {
  if (!npc || npc.role !== "merchant") return false;
  if (!Array.isArray(npc.items) || !npc.items.length) return false;
  for (let i = 0; i < npc.items.length; i++) {
    if (npc.items[i]) return true;
  }
  return false;
}

function pushVendorStation(
  out: StationCoords[],
  seen: Record<string, true>,
  station: StationCoords,
): void {
  const key =
    String(station.map) +
    "|" +
    String(station.id || "") +
    "|" +
    station.x +
    "|" +
    station.y;
  if (seen[key]) return;
  seen[key] = true;
  out.push(station);
}

/**
 * All gold-merchant stations from G maps.
 * Prefers post-processed `map.merchants`, else `map.npcs` with positions,
 * else `map.ref` / findNpcCoords.
 */
export function listVendorSellStations(G?: GLike | null): StationCoords[] {
  const g = G || getG();
  if (!g || !g.maps) return [];
  const out: StationCoords[] = [];
  const seen: Record<string, true> = {};
  const mapNames = Object.keys(g.maps);

  for (let i = 0; i < mapNames.length; i++) {
    const mapName = mapNames[i];
    const map = g.maps[mapName] as {
      merchants?: Array<{
        map?: string;
        x?: number;
        y?: number;
        id?: string;
      }>;
      npcs?: Array<{
        id?: string;
        position?: [number, number] | number[];
      }>;
      ref?: Record<string, { map?: string; x?: number; y?: number; id?: string }>;
    } | null;
    if (!map) continue;

    const merchants = map.merchants;
    if (Array.isArray(merchants) && merchants.length) {
      for (let j = 0; j < merchants.length; j++) {
        const c = merchants[j];
        if (!c) continue;
        const id = c.id != null ? String(c.id) : "";
        const npc = id && g.npcs ? g.npcs[id] : null;
        if (!isGoldMerchantNpc(npc)) continue;
        const x = Number(c.x);
        const y = Number(c.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        pushVendorStation(out, seen, {
          map: String(c.map || mapName),
          x,
          y,
          id: id || undefined,
        });
      }
      continue;
    }

    const npcs = map.npcs;
    if (Array.isArray(npcs)) {
      for (let j = 0; j < npcs.length; j++) {
        const entry = npcs[j];
        if (!entry || entry.id == null) continue;
        const id = String(entry.id);
        const npc = g.npcs ? g.npcs[id] : null;
        if (!isGoldMerchantNpc(npc)) continue;
        const pos = entry.position;
        if (pos && pos.length >= 2) {
          const x = Number(pos[0]);
          const y = Number(pos[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            pushVendorStation(out, seen, { map: mapName, x, y, id });
            continue;
          }
        }
        const fromRef = findNpcCoords(id, g);
        if (fromRef) pushVendorStation(out, seen, fromRef);
      }
    }
  }

  if (!out.length && g.npcs) {
    const ids = Object.keys(g.npcs);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (!isGoldMerchantNpc(g.npcs[id])) continue;
      const coords = findNpcCoords(id, g);
      if (coords) pushVendorStation(out, seen, coords);
    }
  }

  return out;
}

/**
 * Nearest gold merchant for NPC sell().
 * Same-map first (observer/character), else nearest world-wide, else
 * preferred dump id (Gabriel / basics — not Angel / citizen4).
 */
export function findVendorSellStation(
  G?: GLike | null,
  entity?: EntityLike | null,
): StationCoords | null {
  const g = G || getG();
  const stations = listVendorSellStations(g);
  if (!stations.length) {
    for (let i = 0; i < VENDOR_SELL_PREF.length; i++) {
      const coords = findNpcCoords(VENDOR_SELL_PREF[i], g);
      if (coords) return coords;
    }
    return null;
  }

  const ent = resolveObservedEntity(entity);
  const entMap =
    ent && ent.map != null && String(ent.map) ? String(ent.map) : "";
  const sameMap = entMap
    ? stations.filter((s) => s.map === entMap)
    : [];
  const pool = sameMap.length ? sameMap : stations;

  if (!ent || !Number.isFinite(Number(ent.x ?? ent.real_x))) {
    let best: StationCoords | null = null;
    let bestRank = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      const rank = vendorSellPrefRank(s.id);
      if (rank < bestRank) {
        bestRank = rank;
        best = s;
      }
    }
    return best || pool[0] || null;
  }

  let best: StationCoords | null = null;
  let bestDist = Infinity;
  let bestRank = Infinity;
  for (let i = 0; i < pool.length; i++) {
    const s = pool[i];
    const dist = distToStation(ent, s);
    const rank = vendorSellPrefRank(s.id);
    if (
      !best ||
      dist < bestDist - 0.5 ||
      (Math.abs(dist - bestDist) <= 0.5 && rank < bestRank)
    ) {
      best = s;
      bestDist = dist;
      bestRank = rank;
    }
  }
  return best;
}

/**
 * First merchant that sells `itemName` (post-process `map.items[name]`),
 * else NPC whose `items` list includes it, else scrolls NPC.
 * Computer skips travel — still used as the buy() proxy target on the server.
 */
export function findVendorCoordsForItem(
  itemName: string,
  G?: GLike | null,
): StationCoords | null {
  const g = G || getG();
  const name = String(itemName || "").trim();
  if (!g || !name) return null;

  if (g.maps) {
    const mapNames = Object.keys(g.maps);
    for (let i = 0; i < mapNames.length; i++) {
      const mapName = mapNames[i];
      const map = g.maps[mapName] as {
        items?: Record<string, Array<{ map?: string; x?: number; y?: number; id?: string }>>;
      } | null;
      const locs = map && map.items && map.items[name];
      if (!locs || !locs.length) continue;
      const c = locs[0];
      const x = Number(c.x);
      const y = Number(c.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      return {
        map: String(c.map || mapName),
        x,
        y,
        id: String(c.id || name),
      };
    }
  }

  if (g.npcs) {
    const npcIds = Object.keys(g.npcs);
    for (let i = 0; i < npcIds.length; i++) {
      const id = npcIds[i];
      const npc = g.npcs[id] as { items?: Array<string | null> } | null;
      if (!npc || !Array.isArray(npc.items)) continue;
      let hit = false;
      for (let j = 0; j < npc.items.length; j++) {
        if (npc.items[j] === name) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;
      const coords = findNpcCoords(id, g);
      if (coords) return coords;
    }
  }

  return findNpcCoords("scrolls", g);
}

function distToStation(
  ent: EntityLike,
  station: StationCoords,
): number {
  if (typeof window !== "undefined" && typeof window.simple_distance === "function") {
    return simpleDistance(ent, station);
  }
  const ax = ent.real_x ?? ent.x ?? 0;
  const ay = ent.real_y ?? ent.y ?? 0;
  const dx = Number(ax) - station.x;
  const dy = Number(ay) - station.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function entityAtStation(
  ent: EntityLike | null | undefined,
  station: StationCoords | null,
): { inRange: boolean; dist?: number } {
  if (!ent || !station) return { inRange: false };
  const entMap = ent.map != null ? String(ent.map) : "";
  if (entMap && entMap !== station.map) return { inRange: false };
  const dist = distToStation(ent, station);
  if (!Number.isFinite(dist)) return { inRange: false };
  return { inRange: dist <= STATION_SELL_DIST, dist };
}

function resolveObservedEntity(
  explicit?: EntityLike | null,
): EntityLike | null {
  if (explicit !== undefined) return explicit;
  if (typeof window === "undefined") return null;
  try {
    return getObserving() || window.observing || null;
  } catch {
    return window.observing || null;
  }
}

export function evaluateStationAccess(
  station: StationCoords | null,
  options?: {
    items?: Array<{ name?: string } | null | undefined> | null;
    entity?: EntityLike | null;
  },
): StationAccess {
  const hasComputer = observingHasComputer(options && options.items);
  const ent = resolveObservedEntity(options && options.entity);
  if (isBankMap(ent && ent.map)) {
    return {
      ok: false,
      hasComputer,
      inRange: false,
      inBank: true,
      station,
      reason: "Cannot use shrine in bank — will leave bank first",
    };
  }
  if (hasComputer) {
    return {
      ok: true,
      hasComputer: true,
      inRange: true,
      station,
    };
  }
  const { inRange, dist } = entityAtStation(ent, station);
  if (inRange) {
    return {
      ok: true,
      hasComputer: false,
      inRange: true,
      station,
    };
  }
  const where = station
    ? station.id || station.map
    : "station";
  const distLabel =
    dist != null && Number.isFinite(dist)
      ? ` · ${Math.round(dist)}px`
      : "";
  return {
    ok: false,
    hasComputer: false,
    inRange: false,
    station,
    reason: station
      ? `Need computer or within ${STATION_SELL_DIST}px of ${where}${distLabel}`
      : "Need computer or a nearby station",
  };
}
