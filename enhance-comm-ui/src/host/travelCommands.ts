/**
 * Observed-character travel & movement commands (`o:command` → code_eval).
 */

import { emitObserverCommand, getG, getObserving } from "./al";
import { commLogText, wrapCommandScript } from "./commandScript";
import { showBatchProgressToast } from "../ui/chrome/batchProgressToast";

function lit(v: string): string {
  return JSON.stringify(v);
}

export function travelToMapCommand(map: string, label?: string): boolean {
  const m = String(map || "").trim();
  if (!m) return false;
  const tag = label || m;
  const script = wrapCommandScript(
    [
      `game_log(${lit(commLogText("travel → " + tag))});`,
      `try{await smart_move(${lit(m)});game_log(${lit(commLogText("arrived · " + tag))});}`,
      `catch(__e){game_log(${lit(commLogText("travel failed · " + tag))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
    ].join(""),
  );
  const ok = emitObserverCommand(script, `travel ${tag}`);
  if (ok) {
    showBatchProgressToast({
      label: `Traveling → ${tag}`,
      total: 1,
      durationMs: 4000,
    });
  }
  return ok;
}

export function travelToCoordsCommand(
  coords: { map: string; x: number; y: number },
  label?: string,
): boolean {
  const m = String(coords.map || "").trim();
  const x = Math.round(Number(coords.x) || 0);
  const y = Math.round(Number(coords.y) || 0);
  if (!m) return false;
  const tag = label || `${m} (${x}, ${y})`;
  const script = wrapCommandScript(
    [
      `game_log(${lit(commLogText("travel → " + tag))});`,
      `try{await smart_move({map:${lit(m)},x:${x},y:${y}});game_log(${lit(commLogText("arrived · " + tag))});}`,
      `catch(__e){game_log(${lit(commLogText("travel failed · " + tag))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
    ].join(""),
  );
  const ok = emitObserverCommand(script, `travel ${tag}`);
  if (ok) {
    showBatchProgressToast({
      label: `Traveling → ${tag}`,
      total: 1,
      durationMs: 4000,
    });
  }
  return ok;
}

export function useTownCommand(): boolean {
  const script = wrapCommandScript(
    [
      `game_log(${lit(commLogText("town"))});`,
      `try{await use_skill("town");}`,
      `catch(__e){game_log(${lit(commLogText("town failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
    ].join(""),
  );
  return emitObserverCommand(script, "town");
}

export function stopMoveCommand(): boolean {
  const script = wrapCommandScript(
    `try{stop("move");stop("smart");game_log(${lit(commLogText("movement stopped"))});}catch(__e){}`,
  );
  return emitObserverCommand(script, "stop move");
}

export function moveToPointCommand(x: number, y: number): boolean {
  const tx = Math.round(Number(x) || 0);
  const ty = Math.round(Number(y) || 0);
  const script = wrapCommandScript(
    `try{await xmove(${tx},${ty});}catch(__e){}`,
  );
  return emitObserverCommand(script, `move (${tx},${ty})`);
}

let clickMoveEnabled = false;
let clickMoveInstalled = false;

export function isClickMoveEnabled(): boolean {
  return clickMoveEnabled;
}

export function setClickMoveEnabled(on: boolean): void {
  clickMoveEnabled = !!on;
  if (clickMoveEnabled) installWorldClickMove();
}

function screenToWorldXY(clientX: number, clientY: number): { x: number; y: number } | null {
  const w = window as unknown as {
    map?: { real_x?: number; real_y?: number; x?: number; y?: number };
    scale?: number;
    width?: number;
    height?: number;
    observing?: { real_x?: number; real_y?: number; x?: number; y?: number };
  };
  const sc = Number(w.scale) || 1;
  const vw = Number(w.width) || window.innerWidth;
  const vh = Number(w.height) || window.innerHeight;
  if (w.map && Number.isFinite(Number(w.map.real_x)) && Number.isFinite(Number(w.map.real_y))) {
    return {
      x: Number(w.map.real_x) + (clientX - vw / 2) / sc,
      y: Number(w.map.real_y) + (clientY - vh / 2) / sc,
    };
  }
  const obs = w.observing;
  if (!obs) return null;
  const ox = obs.real_x != null ? Number(obs.real_x) : Number(obs.x) || 0;
  const oy = obs.real_y != null ? Number(obs.real_y) : Number(obs.y) || 0;
  return {
    x: ox + (clientX - vw / 2) / sc,
    y: oy + (clientY - vh / 2) / sc,
  };
}

function findDoorAtWorld(wx: number, wy: number): string | null {
  const obs = getObserving();
  const map = obs && obs.map ? String(obs.map) : "";
  const G = getG();
  if (!map || !G || !G.maps || !G.maps[map]) return null;
  const rawDoors = (G.maps[map] as { doors?: unknown[] }).doors;
  if (!Array.isArray(rawDoors)) return null;
  for (let i = 0; i < rawDoors.length; i++) {
    const d = rawDoors[i];
    if (!Array.isArray(d) || d.length < 5) continue;
    const dx = Number(d[0]);
    const dy = Number(d[1]);
    const dw = Math.max(24, Number(d[2]) || 32);
    const dh = Math.max(24, Number(d[3]) || 32);
    const toMap = String(d[4] || "");
    if (!toMap) continue;
    if (
      wx >= dx - dw / 2 &&
      wx <= dx + dw / 2 &&
      wy >= dy - dh &&
      wy <= dy + 12
    ) {
      return toMap;
    }
  }
  return null;
}

/**
 * Click-to-move & click-on-door on the /comm world canvas.
 * Active on Shift+Click always, or plain Left-Click when Click-Move is toggled ON.
 */
export function installWorldClickMove(): void {
  if (clickMoveInstalled || typeof window === "undefined") return;
  clickMoveInstalled = true;
  let downX = 0;
  let downY = 0;
  let downTarget: EventTarget | null = null;

  window.addEventListener(
    "pointerdown",
    (ev) => {
      if (ev.button !== 0) return;
      downX = ev.clientX;
      downY = ev.clientY;
      downTarget = ev.target;
    },
    true,
  );

  window.addEventListener(
    "pointerup",
    (ev) => {
      if (ev.button !== 0) return;
      if (!clickMoveEnabled && !ev.shiftKey) return;
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const el = downTarget as HTMLElement | null;
      if (!el || el.tagName !== "CANVAS") return;
      const world = screenToWorldXY(ev.clientX, ev.clientY);
      if (!world) return;
      const doorMap = findDoorAtWorld(world.x, world.y);
      if (doorMap) {
        travelToMapCommand(doorMap, doorMap);
      } else {
        moveToPointCommand(world.x, world.y);
      }
    },
    true,
  );
}

export type MapDoorEntry = {
  toMap: string;
  x: number;
  y: number;
  spawn: number;
};

/** List doors on the currently observed map from `G.maps[map].doors`. */
export function listCurrentMapDoors(): { map: string; doors: MapDoorEntry[] } {
  const obs = getObserving();
  const map = obs && obs.map ? String(obs.map) : "";
  const G = getG();
  if (!map || !G || !G.maps || !G.maps[map]) return { map, doors: [] };
  const rawDoors = (G.maps[map] as { doors?: unknown[] }).doors;
  if (!Array.isArray(rawDoors)) return { map, doors: [] };
  const seen = new Set<string>();
  const out: MapDoorEntry[] = [];
  for (let i = 0; i < rawDoors.length; i++) {
    const d = rawDoors[i];
    if (!Array.isArray(d) || d.length < 5) continue;
    const x = Number(d[0]);
    const y = Number(d[1]);
    const toMap = String(d[4] || "");
    const spawn = d.length > 5 ? Number(d[5]) || 0 : 0;
    if (!toMap) continue;
    const key = `${toMap}:${spawn}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ toMap, x, y, spawn });
  }
  return { map, doors: out };
}
