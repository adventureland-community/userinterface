/**
 * Lightweight floating progress bar toast for background batch commands
 * (e.g. Bank batch withdraw / swap) that continue after their dialog closes.
 */

let activeEl: HTMLDivElement | null = null;
let activeTimer: number | null = null;

function clearActive(): void {
  if (activeTimer != null) {
    window.clearInterval(activeTimer);
    activeTimer = null;
  }
  if (activeEl) {
    activeEl.remove();
    activeEl = null;
  }
}

export function showBatchProgressToast(opts: {
  label: string;
  total: number;
  durationMs: number;
}): void {
  if (typeof document === "undefined" || !(opts.total >= 1)) return;
  clearActive();

  const duration = Math.max(900, opts.durationMs | 0);
  const started = Date.now();

  const wrap = document.createElement("div");
  wrap.className = "ecu-batch-toast";
  wrap.style.cssText = [
    "position:fixed",
    "left:50%",
    "bottom:calc(18px + env(safe-area-inset-bottom, 0px))",
    "transform:translateX(-50%)",
    "z-index:2147483002",
    "min-width:240px",
    "max-width:min(360px, 92vw)",
    "padding:8px 12px",
    "background:#121318",
    "border:1px solid #5a5d66",
    "border-radius:6px",
    "box-shadow:0 10px 28px rgba(0,0,0,0.8)",
    "color:#f0f1f4",
    "font-family:system-ui,-apple-system,'Segoe UI',sans-serif",
    "font-size:12px",
    "pointer-events:none",
    "display:flex",
    "flex-direction:column",
    "gap:5px",
  ].join(";");

  const row = document.createElement("div");
  row.style.cssText =
    "display:flex;justify-content:space-between;gap:10px;font-variant-numeric:tabular-nums;";
  const lbl = document.createElement("span");
  lbl.textContent = opts.label;
  lbl.style.cssText =
    "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e8cf7a;font-weight:500;";
  const pctEl = document.createElement("span");
  pctEl.textContent = "0%";
  pctEl.style.color = "#c8cdd8";
  row.appendChild(lbl);
  row.appendChild(pctEl);

  const track = document.createElement("div");
  track.style.cssText =
    "width:100%;height:6px;border-radius:3px;background:rgba(255,255,255,0.1);overflow:hidden;";
  const fill = document.createElement("div");
  fill.style.cssText =
    "height:100%;width:0%;background:linear-gradient(90deg,#c9a227 0%,#f0d680 100%);transition:width 120ms linear;";
  track.appendChild(fill);

  wrap.appendChild(row);
  wrap.appendChild(track);
  document.body.appendChild(wrap);
  activeEl = wrap;

  const tick = () => {
    const elapsed = Date.now() - started;
    const ratio = Math.min(1, elapsed / duration);
    const pct = Math.round(ratio * 100);
    pctEl.textContent = `${pct}%`;
    fill.style.width = `${pct}%`;
    if (ratio >= 1) {
      fill.style.background =
        "linear-gradient(90deg,#3dba5f 0%,#6ee08d 100%)";
      lbl.style.color = "#9ee0b4";
      if (activeTimer != null) {
        window.clearInterval(activeTimer);
        activeTimer = null;
      }
      window.setTimeout(() => {
        if (activeEl === wrap) clearActive();
      }, 900);
    }
  };

  tick();
  activeTimer = window.setInterval(tick, 120);
}
