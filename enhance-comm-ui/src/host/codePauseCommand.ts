/**
 * Cooperative bot code pause toggle (`globalThis.__ecuPaused = true / false`).
 * Works identically in both the official client iframe and caracAL's Node VM.
 */

import { emitObserverCommand, getObservingId } from "./al";
import { commLogText, wrapCommandScript } from "./commandScript";

const GUIDE_DISMISS_KEY = "ecu_hide_pause_guide_v1";

const pausedByChar = new Map<string, boolean>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      /* ignore listener errors */
    }
  }
}

export function subscribeCodePause(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function isObservedCodePaused(): boolean {
  const id = getObservingId();
  if (!id) return false;
  return pausedByChar.get(id) === true;
}

export function shouldShowPauseGuide(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_DISMISS_KEY) !== "1";
  } catch {
    return true;
  }
}

export function setPauseGuideDismissed(dismissed: boolean): void {
  try {
    if (dismissed) window.localStorage.setItem(GUIDE_DISMISS_KEY, "1");
    else window.localStorage.removeItem(GUIDE_DISMISS_KEY);
  } catch {
    /* ignore storage errors */
  }
}

export function buildSetCodePausedScript(paused: boolean): string {
  const flag = paused ? "true" : "false";
  const msg = commLogText(
    paused
      ? "code paused (globalThis.__ecuPaused = true)"
      : "code resumed (globalThis.__ecuPaused = false)",
  );
  return wrapCommandScript(
    `globalThis.__ecuPaused=${flag};game_log(${JSON.stringify(msg)});`,
  );
}

export function setObservedCodePaused(paused: boolean): boolean {
  const id = getObservingId();
  if (!id) return false;
  const ok = emitObserverCommand(
    buildSetCodePausedScript(paused),
    paused ? "pause code" : "resume code",
  );
  if (!ok) return false;
  pausedByChar.set(id, paused);
  notify();
  return true;
}

export function toggleObservedCodePaused(): boolean {
  return setObservedCodePaused(!isObservedCodePaused());
}
