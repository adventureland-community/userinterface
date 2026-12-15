/**
 * Custom Batch Dismantle quantity dialog (replaces window.prompt).
 * Works on both desktop and mobile (bottom sheet <= 640px).
 */

import { getG } from "../../host/stationCommands";
import {
  itemDisplayName,
  itemInstanceHtml,
  itemInstanceLabel,
} from "../../lib/gameIcon";

let cssInjected = false;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-dismantle-batch-css";
  style.textContent = `
.ecu-dmb-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483006;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}
.ecu-dmb {
  width: min(380px, 94vw);
  background: #121318;
  border: 2px solid #5a5d66;
  border-radius: 6px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.88);
  padding: 14px;
  color: #f0f1f4;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-sizing: border-box;
}
.ecu-dmb__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #2b2e36;
}
.ecu-dmb__title {
  font-size: 14px;
  font-weight: 600;
  color: #f5f6f8;
}
.ecu-dmb__sub {
  font-size: 11px;
  color: #9aa2b2;
  margin-top: 2px;
}
.ecu-dmb__row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ecu-dmb__input {
  width: 68px;
  height: 34px;
  padding: 0 6px;
  background: #1b1d24;
  border: 1px solid #484d5c;
  border-radius: 4px;
  color: #f5f6f8;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;
  box-sizing: border-box;
  -moz-appearance: textfield;
}
.ecu-dmb__input::-webkit-outer-spin-button,
.ecu-dmb__input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.ecu-dmb__chip {
  height: 34px;
  min-width: 34px;
  padding: 0 10px;
  background: #1d2028;
  border: 1px solid #3e4352;
  border-radius: 4px;
  color: #d8dce6;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.ecu-dmb__chip:hover {
  background: #272b36;
  border-color: #646c82;
}
.ecu-dmb__outputs {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  background: #171920;
  border: 1px solid #2b2e36;
  border-radius: 5px;
}
.ecu-dmb__outputs-lbl {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #8cb4e8;
}
.ecu-dmb__outRow {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #e6e8ee;
}
.ecu-dmb__outName {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-dmb__outVal {
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: #9ee0b4;
}
.ecu-dmb__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid #2b2e36;
}
.ecu-dmb__cost {
  font-size: 12px;
  font-weight: 500;
  color: #e8cf7a;
  font-variant-numeric: tabular-nums;
}
.ecu-dmb__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.ecu-dmb__btn {
  min-height: 36px;
  padding: 6px 14px;
  border-radius: 4px;
  border: 1px solid #484d5c;
  background: #1e212a;
  color: #e6e8ee;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.ecu-dmb__btn.is-primary {
  border-color: #a88934;
  background: #2b2412;
  color: #f5de8a;
}
.ecu-dmb__btn.is-primary:hover:not(:disabled) {
  background: #382f18;
  border-color: #d4b04a;
}
@media (max-width: 640px) {
  .ecu-dmb-backdrop {
    align-items: flex-end;
    justify-content: stretch;
  }
  .ecu-dmb {
    width: 100vw;
    max-width: 100vw;
    border-left-width: 0;
    border-right-width: 0;
    border-bottom-width: 0;
    border-radius: 12px 12px 0 0;
    padding: 16px 14px calc(16px + env(safe-area-inset-bottom, 0px));
  }
  .ecu-dmb__btn,
  .ecu-dmb__chip {
    min-height: 44px;
  }
}
`;
  document.head.appendChild(style);
}

function fmtGold(n: number): string {
  if (!(n > 0)) return "0";
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return (m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)) + "M";
  }
  if (n >= 1_000) {
    const k = n / 1_000;
    return (k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)) + "k";
  }
  return String(Math.round(n));
}

export function showDismantleBatchDialog(opts: {
  itemName: string;
  level: number;
  title?: string | null;
  maxCount: number;
  unitCost: number;
  onConfirm: (count: number) => void;
}): void {
  ensureCss();
  const max = Math.max(1, opts.maxCount | 0);
  let qty = max;

  const backdrop = document.createElement("div");
  backdrop.className = "ecu-dmb-backdrop";
  const panel = document.createElement("div");
  panel.className = "ecu-dmb";
  backdrop.appendChild(panel);

  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    backdrop.remove();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      close();
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      opts.onConfirm(qty);
      close();
    }
  };
  document.addEventListener("keydown", onKey, true);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });

  // Header
  const head = document.createElement("div");
  head.className = "ecu-dmb__head";
  const ico = document.createElement("span");
  ico.innerHTML = itemInstanceHtml(opts.itemName, {
    level: opts.level > 0 ? opts.level : undefined,
    p: opts.title != null ? String(opts.title) : undefined,
    size: 32,
    bare: true,
  });
  const meta = document.createElement("div");
  const titleEl = document.createElement("div");
  titleEl.className = "ecu-dmb__title";
  titleEl.textContent =
    "Dismantle · " +
    itemInstanceLabel(opts.itemName, {
      level: opts.level > 0 ? opts.level : undefined,
      p: opts.title,
    });
  const subEl = document.createElement("div");
  subEl.className = "ecu-dmb__sub";
  subEl.textContent =
    `Available: ${max}` +
    (opts.unitCost > 0 ? ` · ${fmtGold(opts.unitCost)} gold each` : "");
  meta.appendChild(titleEl);
  meta.appendChild(subEl);
  head.appendChild(ico);
  head.appendChild(meta);
  panel.appendChild(head);

  // Quantity controls
  const row = document.createElement("div");
  row.className = "ecu-dmb__row";
  const input = document.createElement("input");
  input.type = "number";
  input.min = "1";
  input.max = String(max);
  input.value = String(qty);
  input.className = "ecu-dmb__input";

  const makeChip = (label: string, onClick: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ecu-dmb__chip";
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  };

  const setQty = (n: number) => {
    qty = Math.max(1, Math.min(max, n | 0));
    input.value = String(qty);
    paint();
  };

  row.appendChild(makeChip("−", () => setQty(qty - 1)));
  row.appendChild(input);
  row.appendChild(makeChip("+", () => setQty(qty + 1)));
  if (max >= 10) {
    row.appendChild(makeChip("Half", () => setQty(Math.floor(max / 2))));
  }
  row.appendChild(makeChip(`Max (${max})`, () => setQty(max)));
  input.addEventListener("input", () => {
    const n = Number(input.value) | 0;
    if (n >= 1) {
      qty = Math.min(max, n);
      paint();
    }
  });
  panel.appendChild(row);

  // Outputs from G.dismantle[itemName].items
  const G = getG();
  const dismantleMap = (G as { dismantle?: Record<string, { items?: unknown[] }> } | null)?.dismantle;
  const rawOutputs = dismantleMap && dismantleMap[opts.itemName]?.items;
  const parsedOutputs: Array<{ chance: number; name: string }> = [];
  if (Array.isArray(rawOutputs)) {
    for (let i = 0; i < rawOutputs.length; i++) {
      const entry = rawOutputs[i];
      if (!Array.isArray(entry) || entry.length < 2) continue;
      const chance = Number(entry[0]);
      const outName = String(entry[1] || "");
      if (!outName || !Number.isFinite(chance) || chance <= 0) continue;
      parsedOutputs.push({ chance, name: outName });
    }
  }

  const outBox = document.createElement("div");
  outBox.className = "ecu-dmb__outputs";
  if (parsedOutputs.length > 0) {
    panel.appendChild(outBox);
  }

  const foot = document.createElement("div");
  foot.className = "ecu-dmb__foot";
  const costEl = document.createElement("div");
  costEl.className = "ecu-dmb__cost";

  const actions = document.createElement("div");
  actions.className = "ecu-dmb__actions";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "ecu-dmb__btn";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", close);

  const okBtn = document.createElement("button");
  okBtn.type = "button";
  okBtn.className = "ecu-dmb__btn is-primary";
  okBtn.addEventListener("click", () => {
    opts.onConfirm(qty);
    close();
  });
  actions.appendChild(cancelBtn);
  actions.appendChild(okBtn);
  foot.appendChild(costEl);
  foot.appendChild(actions);
  panel.appendChild(foot);

  const paint = () => {
    if (parsedOutputs.length > 0) {
      outBox.innerHTML = "";
      const outLbl = document.createElement("div");
      outLbl.className = "ecu-dmb__outputs-lbl";
      outLbl.textContent = `Output (for ×${qty})`;
      outBox.appendChild(outLbl);
      for (let i = 0; i < parsedOutputs.length; i++) {
        const o = parsedOutputs[i];
        const r = document.createElement("div");
        r.className = "ecu-dmb__outRow";
        const oIco = document.createElement("span");
        oIco.innerHTML = itemInstanceHtml(o.name, { size: 22, bare: true });
        const oName = document.createElement("span");
        oName.className = "ecu-dmb__outName";
        oName.textContent = itemDisplayName(o.name);
        const oVal = document.createElement("span");
        oVal.className = "ecu-dmb__outVal";
        if (o.chance >= 1) {
          oVal.textContent = `×${Math.round(o.chance * qty)}`;
        } else {
          const pct = Math.round(o.chance * 100);
          const expected = (o.chance * qty).toFixed(1).replace(/\.0$/, "");
          oVal.textContent = `${pct}% (~${expected})`;
        }
        r.appendChild(oIco);
        r.appendChild(oName);
        r.appendChild(oVal);
        outBox.appendChild(r);
      }
    }
    costEl.textContent =
      opts.unitCost > 0
        ? `Cost: ${fmtGold(opts.unitCost * qty)}`
        : "";
    okBtn.textContent = `Dismantle (${qty})`;
  };

  paint();
  document.body.appendChild(backdrop);
  input.focus();
  input.select();
}
