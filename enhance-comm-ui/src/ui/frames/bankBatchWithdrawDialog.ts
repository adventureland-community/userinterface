/**
 * Batch Withdraw / Swap dialog for Bank panel.
 * Lets the user choose how many matching bank slots to withdraw and explicitly
 * pick which inventory slots (if any) may be swapped into the bank.
 */

import { getCachedBankSnapshot } from "../../host/bank/bankCache";
import {
  bankBatchRetrieveCommand,
  type BankBatchRetrieveOp,
} from "../../host/bank/bankCommands";
import { observingBagItems } from "../../host/stationCommands";
import { itemInstanceHtml, itemInstanceLabel } from "../../lib/gameIcon";
import type { BankSlotMenuItem } from "./bankSlotContextMenu";

export type BankSlotLocation = {
  pack: string;
  index: number;
};

let cssInjected = false;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-bank-batch-css";
  style.textContent = `
.ecu-bbw-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483005;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}
.ecu-bbw {
  width: min(480px, 94vw);
  max-height: min(90vh, 760px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: #121318;
  border: 2px solid #5a5d66;
  border-radius: 6px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.88);
  color: #f0f1f4;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
  box-sizing: border-box;
}
.ecu-bbw__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #2b2e36;
}
.ecu-bbw__head-meta {
  flex: 1;
  min-width: 0;
}
.ecu-bbw__title {
  font-size: 14px;
  font-weight: 600;
  color: #f5f6f8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-bbw__sub {
  font-size: 11px;
  color: #9aa2b2;
  margin-top: 2px;
}
.ecu-bbw__qtyRow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ecu-bbw__qtyRow label {
  font-size: 12px;
  color: #c8cdd8;
  margin-right: 4px;
}
.ecu-bbw__qtyInput {
  width: 64px;
  min-height: 32px;
  padding: 4px 8px;
  background: #1b1d24;
  border: 1px solid #484d5c;
  border-radius: 4px;
  color: #f5f6f8;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.ecu-bbw__chip {
  min-height: 32px;
  padding: 4px 10px;
  background: #1d2028;
  border: 1px solid #3e4352;
  border-radius: 4px;
  color: #d8dce6;
  font-size: 12px;
  cursor: pointer;
}
.ecu-bbw__chip:hover {
  background: #272b36;
  border-color: #646c82;
}
.ecu-bbw__status {
  padding: 7px 10px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.35;
  background: #191b22;
  border: 1px solid #2f3340;
  color: #b8c0d0;
}
.ecu-bbw__status.is-need {
  border-color: #7a6228;
  background: #221d12;
  color: #f0d680;
}
.ecu-bbw__status.is-ok {
  border-color: #2f6b44;
  background: #112117;
  color: #9ee0b4;
}
.ecu-bbw__bagLabel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9aa2b2;
}
.ecu-bbw__bagGrid {
  flex: 1 1 auto;
  min-height: 120px;
  max-height: 300px;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 6px;
  padding: 2px;
}
.ecu-bbw__bagItem {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: #191b20;
  border: 1px solid #2b2e36;
  border-radius: 4px;
  color: #e4e6ec;
  cursor: pointer;
  text-align: left;
  font-size: 11px;
  min-height: 40px;
}
.ecu-bbw__bagItem:hover {
  background: #222630;
  border-color: #50586d;
}
.ecu-bbw__bagItem.is-selected {
  background: #262114;
  border-color: #d4b04a;
  color: #fff3c4;
}
.ecu-bbw__bagItem-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-bbw__bagItem-slot {
  font-size: 10px;
  color: #7e8799;
  font-variant-numeric: tabular-nums;
}
.ecu-bbw__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #2b2e36;
}
.ecu-bbw__btn {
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
.ecu-bbw__btn:hover:not(:disabled) {
  background: #282c38;
}
.ecu-bbw__btn.is-primary {
  border-color: #a88934;
  background: #2b2412;
  color: #f5de8a;
}
.ecu-bbw__btn.is-primary:hover:not(:disabled) {
  background: #382f18;
  border-color: #d4b04a;
}
.ecu-bbw__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (max-width: 640px) {
  .ecu-bbw-backdrop {
    align-items: flex-end;
    justify-content: stretch;
  }
  .ecu-bbw {
    width: 100vw;
    max-width: 100vw;
    max-height: 92dvh;
    border-left-width: 0;
    border-right-width: 0;
    border-bottom-width: 0;
    border-radius: 12px 12px 0 0;
    padding: 14px 12px calc(14px + env(safe-area-inset-bottom, 0px));
  }
  .ecu-bbw__btn,
  .ecu-bbw__chip {
    min-height: 44px;
  }
}
`;
  document.head.appendChild(style);
}

function titleKey(p: string | null | undefined): string {
  return p != null && String(p).trim() !== "" ? String(p) : "";
}

/** Find all bank slots matching (name, level, p), with the clicked slot first. */
export function findMatchingBankSlots(
  primaryPack: string,
  primaryIndex: number,
  item: BankSlotMenuItem,
): BankSlotLocation[] {
  const out: BankSlotLocation[] = [{ pack: primaryPack, index: primaryIndex }];
  const snap = getCachedBankSnapshot();
  if (!snap || !snap.packs) return out;
  const wantName = String(item.name || "");
  const wantLevel = item.level != null ? Number(item.level) : 0;
  const wantTitle = titleKey(item.p);
  const packIds = Object.keys(snap.packs);
  for (let i = 0; i < packIds.length; i++) {
    const packId = packIds[i];
    const slots = snap.packs[packId];
    if (!Array.isArray(slots)) continue;
    for (let idx = 0; idx < slots.length; idx++) {
      if (packId === primaryPack && idx === primaryIndex) continue;
      const s = slots[idx];
      if (!s || s.name !== wantName) continue;
      const lv = s.level != null ? Number(s.level) : 0;
      if (lv !== wantLevel) continue;
      if (titleKey(s.p) !== wantTitle) continue;
      out.push({ pack: packId, index: idx });
    }
  }
  return out;
}

export function showBankBatchWithdrawDialog(opts: {
  pack: string;
  index: number;
  item: BankSlotMenuItem;
}): void {
  ensureCss();
  const bankSlots = findMatchingBankSlots(opts.pack, opts.index, opts.item);
  const maxQty = bankSlots.length;

  const bag = observingBagItems() || [];
  let emptyCount = 0;
  const occupied: Array<{
    slot: number;
    name: string;
    level?: number;
    q?: number;
    p?: string | null;
  }> = [];
  const bagCap = Math.max(bag.length, 42);
  for (let i = 0; i < bagCap; i++) {
    const it = bag[i];
    if (!it || !it.name) {
      emptyCount++;
    } else {
      occupied.push({
        slot: i,
        name: String(it.name),
        level: it.level != null ? Number(it.level) : undefined,
        q: it.q != null ? Number(it.q) : undefined,
        p: it.p != null ? String(it.p) : null,
      });
    }
  }

  let qty = Math.min(maxQty, Math.max(1, emptyCount || 1));
  const selectedSwapSlots = new Set<number>();

  const backdrop = document.createElement("div");
  backdrop.className = "ecu-bbw-backdrop";
  const panel = document.createElement("div");
  panel.className = "ecu-bbw";
  backdrop.appendChild(panel);

  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    backdrop.remove();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      close();
    }
  };
  document.addEventListener("keydown", onKey, true);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });

  // Header
  const head = document.createElement("div");
  head.className = "ecu-bbw__head";
  const ico = document.createElement("span");
  ico.innerHTML = itemInstanceHtml(opts.item.name, {
    level: opts.item.level,
    p: opts.item.p != null ? String(opts.item.p) : undefined,
    size: 32,
    bare: true,
  });
  const headMeta = document.createElement("div");
  headMeta.className = "ecu-bbw__head-meta";
  const titleEl = document.createElement("div");
  titleEl.className = "ecu-bbw__title";
  titleEl.textContent =
    "Batch withdraw · " +
    itemInstanceLabel(opts.item.name, {
      level: opts.item.level,
      p: opts.item.p,
    });
  const subEl = document.createElement("div");
  subEl.className = "ecu-bbw__sub";
  subEl.textContent = `${maxQty} matching ${maxQty === 1 ? "slot" : "slots"} in bank · ${emptyCount} empty bag ${emptyCount === 1 ? "slot" : "slots"}`;
  headMeta.appendChild(titleEl);
  headMeta.appendChild(subEl);
  head.appendChild(ico);
  head.appendChild(headMeta);
  panel.appendChild(head);

  // Quantity row
  const qtyRow = document.createElement("div");
  qtyRow.className = "ecu-bbw__qtyRow";
  const qtyLbl = document.createElement("label");
  qtyLbl.textContent = "Slots to withdraw:";
  const qtyInput = document.createElement("input");
  qtyInput.type = "number";
  qtyInput.min = "1";
  qtyInput.max = String(maxQty);
  qtyInput.value = String(qty);
  qtyInput.className = "ecu-bbw__qtyInput";

  const makeChip = (label: string, onClick: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ecu-bbw__chip";
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  };

  qtyRow.appendChild(qtyLbl);
  qtyRow.appendChild(
    makeChip("−", () => {
      qty = Math.max(1, qty - 1);
      qtyInput.value = String(qty);
      paint();
    }),
  );
  qtyRow.appendChild(qtyInput);
  qtyRow.appendChild(
    makeChip("+", () => {
      qty = Math.min(maxQty, qty + 1);
      qtyInput.value = String(qty);
      paint();
    }),
  );
  if (emptyCount > 0 && emptyCount < maxQty) {
    qtyRow.appendChild(
      makeChip(`Fill empty (${emptyCount})`, () => {
        qty = emptyCount;
        qtyInput.value = String(qty);
        paint();
      }),
    );
  }
  qtyRow.appendChild(
    makeChip(`Max (${maxQty})`, () => {
      qty = maxQty;
      qtyInput.value = String(qty);
      paint();
    }),
  );
  qtyInput.addEventListener("input", () => {
    const n = Number(qtyInput.value) | 0;
    qty = Math.max(1, Math.min(maxQty, n || 1));
    paint();
  });
  panel.appendChild(qtyRow);

  // Status bar
  const statusEl = document.createElement("div");
  statusEl.className = "ecu-bbw__status";
  panel.appendChild(statusEl);

  // Bag picker header + grid
  const bagLabel = document.createElement("div");
  bagLabel.className = "ecu-bbw__bagLabel";
  const bagLabelText = document.createElement("span");
  bagLabelText.textContent = "Pick bag items allowed to swap into bank";
  const clearBtn = makeChip("Clear swaps", () => {
    selectedSwapSlots.clear();
    paint();
  });
  bagLabel.appendChild(bagLabelText);
  bagLabel.appendChild(clearBtn);
  panel.appendChild(bagLabel);

  const bagGrid = document.createElement("div");
  bagGrid.className = "ecu-bbw__bagGrid";
  const tileButtons: Array<{ slot: number; btn: HTMLButtonElement }> = [];
  for (let i = 0; i < occupied.length; i++) {
    const bItem = occupied[i];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ecu-bbw__bagItem";
    const bIco = document.createElement("span");
    bIco.innerHTML = itemInstanceHtml(bItem.name, {
      level: bItem.level,
      q: bItem.q,
      p: bItem.p != null ? String(bItem.p) : undefined,
      size: 24,
      bare: true,
    });
    const bName = document.createElement("span");
    bName.className = "ecu-bbw__bagItem-name";
    bName.textContent = itemInstanceLabel(bItem.name, {
      level: bItem.level,
      p: bItem.p,
    });
    const bSlot = document.createElement("span");
    bSlot.className = "ecu-bbw__bagItem-slot";
    bSlot.textContent = `#${bItem.slot}`;
    btn.appendChild(bIco);
    btn.appendChild(bName);
    btn.appendChild(bSlot);
    btn.addEventListener("click", () => {
      if (selectedSwapSlots.has(bItem.slot)) {
        selectedSwapSlots.delete(bItem.slot);
      } else {
        selectedSwapSlots.add(bItem.slot);
      }
      paint();
    });
    bagGrid.appendChild(btn);
    tileButtons.push({ slot: bItem.slot, btn });
  }
  panel.appendChild(bagGrid);

  // Actions
  const actions = document.createElement("div");
  actions.className = "ecu-bbw__actions";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "ecu-bbw__btn";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", close);

  const okBtn = document.createElement("button");
  okBtn.type = "button";
  okBtn.className = "ecu-bbw__btn is-primary";
  okBtn.addEventListener("click", () => {
    const swapList = Array.from(selectedSwapSlots);
    if (emptyCount + swapList.length < qty) return;
    const ops: BankBatchRetrieveOp[] = [];
    for (let i = 0; i < qty; i++) {
      const loc = bankSlots[i];
      // Use explicitly selected swap slots first, then empty bag slots (-1).
      const inv = i < swapList.length ? swapList[i] : -1;
      ops.push({
        pack: loc.pack,
        packSlot: loc.index,
        inv,
        expectName: opts.item.name,
      });
    }
    bankBatchRetrieveCommand(
      ops,
      `bank-batch ${opts.item.name} ×${qty}`,
    );
    close();
  });

  actions.appendChild(cancelBtn);
  actions.appendChild(okBtn);
  panel.appendChild(actions);

  const paint = () => {
    const needSwaps = Math.max(0, qty - emptyCount);
    const pickedSwaps = selectedSwapSlots.size;
    const canRun = qty >= 1 && emptyCount + pickedSwaps >= qty;

    for (let i = 0; i < tileButtons.length; i++) {
      tileButtons[i].btn.classList.toggle(
        "is-selected",
        selectedSwapSlots.has(tileButtons[i].slot),
      );
    }
    clearBtn.style.visibility = pickedSwaps > 0 ? "visible" : "hidden";

    if (!canRun) {
      statusEl.className = "ecu-bbw__status is-need";
      statusEl.textContent = `Need ${needSwaps - pickedSwaps} more bag swap ${needSwaps - pickedSwaps === 1 ? "slot" : "slots"} selected (${pickedSwaps}/${needSwaps} picked · ${emptyCount} empty). Unselected items will not be touched.`;
    } else if (pickedSwaps > 0) {
      const usedSwaps = Math.min(qty, pickedSwaps);
      const usedEmpty = qty - usedSwaps;
      statusEl.className = "ecu-bbw__status is-ok";
      statusEl.textContent = `Ready: withdraw ${qty} (${usedSwaps} ${usedSwaps === 1 ? "swap" : "swaps"} + ${usedEmpty} empty). Unselected bag items stay untouched.`;
    } else {
      statusEl.className = "ecu-bbw__status is-ok";
      statusEl.textContent = `Ready: all ${qty} fit into empty bag slots (${emptyCount} free). Optionally select bag items below to swap instead.`;
    }

    okBtn.disabled = !canRun;
    okBtn.textContent =
      pickedSwaps > 0
        ? `Withdraw / Swap (${qty})`
        : `Withdraw (${qty})`;
  };

  paint();
  document.body.appendChild(backdrop);
}
