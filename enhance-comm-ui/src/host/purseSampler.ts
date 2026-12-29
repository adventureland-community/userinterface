/**
 * Reads the purse and bag of our own fighters while the Farm panel is open.
 *
 * The server tells a viewer a character's gold and items only in the `welcome` of a new connection,
 * and never sends viewers `chest_opened`. So one short connection at a time takes a fresh snapshot
 * and closes again; the connection that draws the map is left alone.
 */
import { getEntitiesRecord, getObserving } from "./al";

/** Time between two snapshots of the same character. */
const EVERY_MS = 20_000;
const RETRY_MS = 60_000;
const TIMEOUT_MS = 10_000;

export type PurseSnapshot = {
  name: string;
  gold: number;
  items: unknown[];
  slots: Record<string, unknown>;
  at: number;
};

type OwnCharacter = {
  name?: string;
  type?: string;
  server?: string;
  secret?: string;
};

const nextAt = new Map<string, number>();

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
          }
        : null,
    );
  });
  return () => close(null);
}

/** Sample until the returned function is called. */
export function startPurseSampler(
  onSnapshot: (snapshot: PurseSnapshot) => void,
): () => void {
  let cancel: (() => void) | null = null;
  let stopped = false;
  const tick = (): void => {
    if (cancel || typeof (window as any).io !== "function") return;
    const now = Date.now();
    const target = purseTargets()
      .filter((ch) => (nextAt.get(ch.name!) || 0) <= now)
      .sort((a, b) => (nextAt.get(a.name!) || 0) - (nextAt.get(b.name!) || 0))[0];
    if (!target) return;
    nextAt.set(target.name!, now + RETRY_MS);
    cancel = readPurse(target, (snapshot) => {
      cancel = null;
      if (!snapshot || stopped) return;
      nextAt.set(snapshot.name, now + EVERY_MS);
      onSnapshot(snapshot);
    });
  };
  const timer = window.setInterval(tick, 1_000);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    cancel?.();
    nextAt.clear();
  };
}
