/**
 * Custom Craft & Batch Craft dialog (replaces cramped context submenu).
 * Shows full recipe names, crisp icons, ingredient have/need breakdown,
 * bank withdraw option, and batch quantity controls.
 */

import {
  batchAutoCraftCommand,
  observingGold,
  withdrawCraftIngredientsCommand,
} from "../../host/stationCommands";
import type { CraftFromBagOffer } from "../../lib/bagStationActions";
import { itemDisplayName, itemInstanceHtml } from "../../lib/gameIcon";
import {
  dismissItemCooltip,
  itemCooltipHandlers,
  itemCooltipHtml,
  nextItemCooltipKey,
} from "../chrome/itemCooltip";

let cssInjected = false;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-craft-batch-css";
  style.textContent = `
.ecu-crb-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483006;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}
.ecu-crb {
  width: min(500px, 95vw);
  max-height: min(90vh, 760px);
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
  gap: 10px;
  box-sizing: border-box;
}
.ecu-crb__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #2b2e36;
}
.ecu-crb__title {
  font-size: 15px;
  font-weight: 600;
  color: #f5de8a;
}
.ecu-crb__list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 220px;
  overflow-y: auto;
  padding-right: 2px;
}
.ecu-crb__recipe {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  background: #191b20;
  border: 1px solid #2b2e36;
  border-radius: 5px;
  color: #e6e8ee;
  cursor: pointer;
  text-align: left;
  box-sizing: border-box;
}
.ecu-crb__recipe:hover {
  background: #222630;
  border-color: #50586d;
}
.ecu-crb__recipe.is-selected {
  background: #252116;
  border-color: #d4b04a;
}
.ecu-crb__recipe.is-dim {
  opacity: 0.65;
}
.ecu-crb__recipe-meta {
  flex: 1;
  min-width: 0;
}
.ecu-crb__recipe-name {
  font-size: 13px;
  font-weight: 600;
  color: #f2f3f5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-crb__recipe-sub {
  font-size: 11px;
  color: #9aa2b2;
  margin-top: 1px;
}
.ecu-crb__pill {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  font-variant-numeric: tabular-nums;
}
.ecu-crb__pill.is-ok {
  background: #13261a;
  border: 1px solid #2f6b44;
  color: #9ee0b4;
}
.ecu-crb__pill.is-miss {
  background: #261616;
  border: 1px solid #6b3030;
  color: #f09e9e;
}
.ecu-crb__detail {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background: #171920;
  border: 1px solid #2b2e36;
  border-radius: 5px;
}
.ecu-crb__secLbl {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #8cb4e8;
}
.ecu-crb__ings {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 6px;
}
.ecu-crb__ing {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 7px;
  background: #12141a;
  border: 1px solid #2b2e36;
  border-radius: 4px;
  font-size: 12px;
}
.ecu-crb__ing.is-ok {
  border-color: #295238;
}
.ecu-crb__ing.is-miss {
  border-color: #5c2a2a;
}
.ecu-crb__ing-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-crb__ing-qty {
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.ecu-crb__ing.is-ok .ecu-crb__ing-qty {
  color: #9ee0b4;
}
.ecu-crb__ing.is-miss .ecu-crb__ing-qty {
  color: #f09e9e;
}
.ecu-crb__qtyRow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ecu-crb__input {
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
.ecu-crb__input::-webkit-outer-spin-button,
.ecu-crb__input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.ecu-crb__chip {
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
.ecu-crb__chip:hover {
  background: #272b36;
  border-color: #646c82;
}
.ecu-crb__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #2b2e36;
}
.ecu-crb__cost {
  font-size: 12px;
  font-weight: 500;
  color: #e8cf7a;
  font-variant-numeric: tabular-nums;
}
.ecu-crb__actions {
  display: flex;
  gap: 8px;
}
.ecu-crb__btn {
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
.ecu-crb__btn.is-primary {
  border-color: #a88934;
  background: #2b2412;
  color: #f5de8a;
}
.ecu-crb__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (max-width: 640px) {
  .ecu-crb-backdrop {
    align-items: flex-end;
    justify-content: stretch;
  }
  .ecu-crb {
    width: 100vw;
    max-width: 100vw;
    max-height: 92dvh;
    border-left-width: 0;
    border-right-width: 0;
    border-bottom-width: 0;
    border-radius: 12px 12px 0 0;
    padding: 14px 12px calc(14px + env(safe-area-inset-bottom, 0px));
  }
  .ecu-crb__btn,
  .ecu-crb__chip {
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

function mountCleanIcon(
  name: string,
  size: number,
  level?: number,
): HTMLSpanElement {
  const span = document.createElement("span");
  span.style.cssText = `display:inline-flex;flex-shrink:0;width:${size}px;height:${size}px;align-items:center;justify-content:center;`;
  span.innerHTML = itemInstanceHtml(name, { size, bare: true });
  const badges = span.querySelectorAll(".iqui, .iuui");
  for (let i = 0; i < badges.length; i++) {
    (badges[i] as HTMLElement).style.display = "none";
  }
  const tipKey = nextItemCooltipKey(name);
  const tipH = itemCooltipHandlers(tipKey, () =>
    itemCooltipHtml({ name, level }),
  );
  span.addEventListener("mouseenter", tipH.onMouseEnter);
  span.addEventListener("mousemove", tipH.onMouseMove);
  span.addEventListener("mouseleave", tipH.onMouseLeave);
  return span;
}

function maxCraftableForOffer(offer: CraftFromBagOffer, gold: number): number {
  if (!offer.bagReady) return 0;
  let max = Number.POSITIVE_INFINITY;
  for (let i = 0; i < offer.ingredients.length; i++) {
    const ing = offer.ingredients[i];
    if (ing.need > 0) {
      max = Math.min(max, Math.floor(ing.bagSlotHave / ing.need));
    }
  }
  if (offer.cost > 0) {
    max = Math.min(max, Math.floor(gold / offer.cost));
  }
  if (!Number.isFinite(max) || max < 0) return 0;
  return max;
}

export function showCraftBatchDialog(opts: {
  sourceItemName: string;
  offers: CraftFromBagOffer[];
}): void {
  if (!opts.offers.length) return;
  ensureCss();
  const gold = observingGold();

  // Default to the first craftable recipe, else first recipe.
  let selectedIdx = opts.offers.findIndex(
    (o) => o.bagReady && (o.access.ok || !!o.station),
  );
  if (selectedIdx < 0) selectedIdx = 0;
  let qty = 1;

  const backdrop = document.createElement("div");
  backdrop.className = "ecu-crb-backdrop";
  const panel = document.createElement("div");
  panel.className = "ecu-crb";
  backdrop.appendChild(panel);

  const close = () => {
    dismissItemCooltip();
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
  head.className = "ecu-crb__head";
  const titleEl = document.createElement("div");
  titleEl.className = "ecu-crb__title";
  titleEl.textContent = `Craft · ${itemDisplayName(opts.sourceItemName)}`;
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "ecu-crb__btn";
  closeBtn.textContent = "Close";
  closeBtn.addEventListener("click", close);
  head.appendChild(titleEl);
  head.appendChild(closeBtn);
  panel.appendChild(head);

  const listEl = document.createElement("div");
  listEl.className = "ecu-crb__list";
  panel.appendChild(listEl);

  const detailEl = document.createElement("div");
  detailEl.className = "ecu-crb__detail";
  panel.appendChild(detailEl);

  const foot = document.createElement("div");
  foot.className = "ecu-crb__foot";
  const costEl = document.createElement("div");
  costEl.className = "ecu-crb__cost";
  const actions = document.createElement("div");
  actions.className = "ecu-crb__actions";
  const withdrawBtn = document.createElement("button");
  withdrawBtn.type = "button";
  withdrawBtn.className = "ecu-crb__btn";
  withdrawBtn.textContent = "Withdraw from bank";
  const craftBtn = document.createElement("button");
  craftBtn.type = "button";
  craftBtn.className = "ecu-crb__btn is-primary";
  actions.appendChild(withdrawBtn);
  actions.appendChild(craftBtn);
  foot.appendChild(costEl);
  foot.appendChild(actions);
  panel.appendChild(foot);

  const paint = () => {
    const offer = opts.offers[selectedIdx];
    const maxN = maxCraftableForOffer(offer, gold);
    const canCraft = maxN >= 1 && (offer.access.ok || !!offer.station);
    if (qty > Math.max(1, maxN)) qty = Math.max(1, maxN);
    if (qty < 1) qty = 1;

    // Recipe list
    listEl.innerHTML = "";
    for (let i = 0; i < opts.offers.length; i++) {
      const o = opts.offers[i];
      const oMax = maxCraftableForOffer(o, gold);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "ecu-crb__recipe" +
        (i === selectedIdx ? " is-selected" : "") +
        (oMax < 1 ? " is-dim" : "");
      btn.appendChild(mountCleanIcon(o.output, 32));
      const meta = document.createElement("div");
      meta.className = "ecu-crb__recipe-meta";
      const nm = document.createElement("div");
      nm.className = "ecu-crb__recipe-name";
      nm.textContent = o.outputName;
      const sub = document.createElement("div");
      sub.className = "ecu-crb__recipe-sub";
      sub.textContent =
        (o.cost > 0 ? `${fmtGold(o.cost)} gold` : "Free") +
        (o.access.ok ? "" : " · travel");
      meta.appendChild(nm);
      meta.appendChild(sub);
      btn.appendChild(meta);

      const pill = document.createElement("span");
      pill.className = "ecu-crb__pill " + (oMax >= 1 ? "is-ok" : "is-miss");
      pill.textContent = oMax >= 1 ? `×${oMax}` : "Missing";
      btn.appendChild(pill);

      btn.addEventListener("click", () => {
        selectedIdx = i;
        qty = Math.max(1, Math.min(1, maxCraftableForOffer(o, gold) || 1));
        paint();
      });
      listEl.appendChild(btn);
    }

    // Selected recipe detail
    detailEl.innerHTML = "";
    const ingLbl = document.createElement("div");
    ingLbl.className = "ecu-crb__secLbl";
    ingLbl.textContent = `Ingredients (for ×${qty})`;
    detailEl.appendChild(ingLbl);

    const ingsGrid = document.createElement("div");
    ingsGrid.className = "ecu-crb__ings";
    for (let i = 0; i < offer.ingredients.length; i++) {
      const ing = offer.ingredients[i];
      const needTotal = ing.need * qty;
      const enough = ing.bagSlotHave >= needTotal;
      const row = document.createElement("div");
      row.className = "ecu-crb__ing " + (enough ? "is-ok" : "is-miss");
      row.appendChild(mountCleanIcon(ing.name, 24, ing.level));
      const nm = document.createElement("span");
      nm.className = "ecu-crb__ing-name";
      nm.textContent =
        itemDisplayName(ing.name) +
        (ing.level != null && ing.level > 0 ? ` +${ing.level}` : "");
      const qSpan = document.createElement("span");
      qSpan.className = "ecu-crb__ing-qty";
      qSpan.textContent = `${ing.bagSlotHave}/${needTotal}`;
      row.appendChild(nm);
      row.appendChild(qSpan);
      ingsGrid.appendChild(row);
    }
    detailEl.appendChild(ingsGrid);

    if (maxN > 1) {
      const qRow = document.createElement("div");
      qRow.className = "ecu-crb__qtyRow";
      const makeChip = (label: string, onClick: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ecu-crb__chip";
        b.textContent = label;
        b.addEventListener("click", onClick);
        return b;
      };
      const input = document.createElement("input");
      input.type = "number";
      input.min = "1";
      input.max = String(maxN);
      input.value = String(qty);
      input.className = "ecu-crb__input";
      input.addEventListener("input", () => {
        const n = Number(input.value) | 0;
        if (n >= 1) {
          qty = Math.min(maxN, n);
          paint();
        }
      });
      qRow.appendChild(makeChip("−", () => { qty = Math.max(1, qty - 1); paint(); }));
      qRow.appendChild(input);
      qRow.appendChild(makeChip("+", () => { qty = Math.min(maxN, qty + 1); paint(); }));
      if (maxN >= 6) {
        qRow.appendChild(makeChip("Half", () => { qty = Math.max(1, Math.floor(maxN / 2)); paint(); }));
      }
      qRow.appendChild(makeChip(`Max (${maxN})`, () => { qty = maxN; paint(); }));
      detailEl.appendChild(qRow);
    }

    costEl.textContent =
      offer.cost > 0 ? `Cost: ${fmtGold(offer.cost * qty)}` : "Free";
    withdrawBtn.style.display = offer.withdrawCanReady ? "" : "none";
    withdrawBtn.onclick = () => {
      withdrawCraftIngredientsCommand(offer);
      close();
    };
    craftBtn.disabled = !canCraft;
    craftBtn.textContent = canCraft
      ? qty > 1
        ? `Craft (${qty})`
        : "Craft"
      : "Missing reagents";
    craftBtn.onclick = () => {
      if (!canCraft) return;
      batchAutoCraftCommand(offer.output, qty, offer.station);
      close();
    };
  };

  paint();
  document.body.appendChild(backdrop);
}
