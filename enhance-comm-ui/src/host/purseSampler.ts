/**
 * Reads the purse and bag of our own fighters while the Farm panel is open.
 *
 * The server tells a viewer a character's gold and items only in the `welcome` of a new connection,
 * and never sends viewers `chest_opened`. So one short connection at a time takes a fresh snapshot
 * and closes again; the connection that draws the map is left alone.
 *
 * The server allows 5 connections per network that are not playing a character, and closes an older
 * one (a hub tab) above that. So this is opt-in, and only one tab samples at a time.
 */
import { getCurrentMap, getEntitiesRecord, getObserving } from "./al";

const RETRY_MS = 60_000;
const TIMEOUT_MS = 10_000;
const LOCK_NAME = "ecu-farm-purse";

export type PurseSnapshot = {
  name: string;
  gold: number;
  items: unknown[];
  slots: Record<string, unknown>;
  at: number;
  /** Time between two snapshots of the same character. */
  everyMs?: number;
  /** In the bank now or since the last snapshot: gold and items may be withdrawals. */
  banked?: boolean;
};

type OwnCharacter = {
  name?: string;
  type?: string;
  server?: string;
  secret?: string;
};

const nextAt = new Map<string, number>();
/** Watched characters seen in the bank since their last snapshot. */
const bankVisits = new Set<string>();

function isBankMap(map: unknown): boolean {
  return typeof map === "string" && /^bank(_|$)/.test(map);
}

/** Run `task` while no other tab runs one; it calls `release` when finished. */
function withTabLock(
  task: (release: () => void) => void,
  onBusy: () => void,
): void {
  const locks = (window as any).navigator?.locks;
  if (!locks) {
    task(() => {});
    return;
  }
  locks
    .request(LOCK_NAME, { ifAvailable: true }, (lock: unknown) => {
      if (!lock) {
        onBusy();
        return undefined;
      }
      return new Promise<void>((release) => task(release));
    })
    .catch(onBusy);
}

/** Own fighters in the watched character's party. Merchants get no share of a mixed party's chests. */
export function purseTargets(): OwnCharacter[] {
  const observing = getObserving();
  const own = ((window as any).X?.characters || []) as OwnCharacter[];
  const watched = own.find((ch) => ch.name === observing?.name && ch.secret);
  if (!observing || !watched) return [];
  const entities = getEntitiesRecord() as Record<string, any>;
  const party = observing.party;
  const fighters = own.filter(
    (ch) =>
      ch.secret &&
      ch.type !== "merchant" &&
      ch.server === watched.server &&
      (ch === watched || (!!party && entities[ch.name!]?.party === party)),
  );
  return fighters.length ? fighters : [watched];
}

function readPurse(
  target: OwnCharacter,
  done: (snapshot: PurseSnapshot | null) => void,
): () => void {
  const w = window as any;
  // Same connection as the client's own init_socket, on a manager of its own.
  const socket = w.io(w.server_address, {
    path: w.server_path,
    secure: location.protocol === "https:",
    transports: ["websocket"],
    query: `map_protocol=1&entity_delta=1&no_graphics=1&desktop=&secret=${target.secret}`,
    forceNew: true,
    reconnection: false,
  });
  let open = true;
  const close = (snapshot: PurseSnapshot | null): void => {
    if (!open) return;
    open = false;
    window.clearTimeout(timer);
    socket.disconnect();
    done(snapshot);
  };
  const timer = window.setTimeout(() => close(null), TIMEOUT_MS);
  socket.on("connect_error", () => close(null));
  socket.on("disconnect", () => close(null));
  socket.on("welcome", (data: any) => {
    const ch = data?.character;
    close(
      ch && ch.name === target.name && typeof ch.gold === "number"
        ? {
            name: ch.name,
            gold: ch.gold,
            items: ch.items || [],
            slots: ch.slots || {},
            at: Date.now(),
            banked: isBankMap(ch.map),
          }
        : null,
    );
  });
  return () => close(null);
}

/** Sample each fighter every `everyMs` until the returned function is called. */
export function startPurseSampler(
  onSnapshot: (snapshot: PurseSnapshot) => void,
  everyMs: number,
): () => void {
  let cancel: (() => void) | null = null;
  let stopped = false;
  let waiting = false;
  const tick = (): void => {
    const watchedName = getObserving()?.name;
    if (watchedName && isBankMap(getCurrentMap())) bankVisits.add(watchedName);
    if (cancel || waiting || typeof (window as any).io !== "function") return;
    const now = Date.now();
    const target = purseTargets()
      .filter((ch) => (nextAt.get(ch.name!) || 0) <= now)
      .sort((a, b) => (nextAt.get(a.name!) || 0) - (nextAt.get(b.name!) || 0))[0];
    if (!target) return;
    waiting = true;
    withTabLock(
      (release) => {
        waiting = false;
        if (stopped) {
          release();
          return;
        }
        nextAt.set(target.name!, now + RETRY_MS);
        cancel = readPurse(target, (snapshot) => {
          cancel = null;
          release();
          if (!snapshot || stopped) return;
          nextAt.set(snapshot.name, now + everyMs);
          const visited = bankVisits.delete(snapshot.name);
          onSnapshot({ ...snapshot, everyMs, banked: snapshot.banked || visited });
        });
      },
      () => {
        waiting = false;
      },
    );
  };
  const timer = window.setInterval(tick, 1_000);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    cancel?.();
    nextAt.clear();
    bankVisits.clear();
  };
}
