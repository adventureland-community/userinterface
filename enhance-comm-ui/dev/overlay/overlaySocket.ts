/**
 * Overlay preview socket stub — enough for ECU `socket.on("hit")` binding.
 * `emit` stays a client→server noop; probes dispatch inbound events via
 * `_callbacks.$hit` (same shape as socket.io / unit-test fakes).
 */

type SocketFn = (...args: unknown[]) => void;

export type OverlaySocket = {
  id: string;
  _callbacks: Record<string, SocketFn[]>;
  on: (ev: string, fn: SocketFn) => void;
  off: (ev: string, fn: SocketFn) => void;
  emit: (...args: unknown[]) => void;
};

export function createOverlaySocket(id: string): OverlaySocket {
  const _callbacks: Record<string, SocketFn[]> = {};
  return {
    id,
    _callbacks,
    on(ev, fn) {
      (_callbacks["$" + ev] ||= []).push(fn);
    },
    off(ev, fn) {
      _callbacks["$" + ev] = (_callbacks["$" + ev] || []).filter((f) => f !== fn);
    },
    emit() {
      /* client → server; no server in overlay */
    },
  };
}

/** Simulate a server→client event for harness probes. */
export function pushOverlaySocketEvent(
  socket: OverlaySocket | null | undefined,
  ev: string,
  data: unknown,
): void {
  if (!socket) return;
  const list = socket._callbacks["$" + ev] || [];
  for (let i = 0; i < list.length; i++) list[i]!(data);
}
