/**
 * TSM-style Crafting Workbench modal — two-pane layout with recipe list
 * (filtered by Bag / Bag+Bank / All), ingredient breakdown, and a Crafting Queue.
 */

import {
  batchAutoCraftCommand,
  batchCraftQueueCommand,
  cachedBankAgg,
  getG,
  observingBagItems,
  observingGold,
  withdrawCraftIngredientsCommand,
} from "../../host/stationCommands";
import { ensureBankSnapshot } from "../../host/bank/bankCache";
import {
  listAllCraftOffers,
  type CraftFromBagOffer,
} from "../../lib/bagStationActions";
import {
  itemDisplayName,
  itemInstanceHtml,
  itemInstanceLabel,
} from "../../lib/gameIcon";
import {
  dismissItemCooltip,
  itemCooltipHandlers,
  itemCooltipHtml,
  nextItemCooltipKey,
} from "../chrome/itemCooltip";

type FilterMode = "have" | "bag" | "all";
type QueueItem = { offer: CraftFromBagOffer; qty: number };

let cssInjected = false;
let activeWindow: HTMLDivElement | null = null;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-craft-workbench-css";
  style.textContent = `
.ecu-cwb {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 9500;
  width: min(860px, 96vw);
  height: min(620px, 88vh);
  background: #0e0e0e;
  border: 2px solid #555;
  border-radius: 2px;
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.88);
  color: #e8e8e8;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
}
.ecu-cwb * {
  scrollbar-width: thin;
  scrollbar-color: #3a3a3a #111;
}
.ecu-cwb__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: #161616;
  border-bottom: 1px solid #333;
  cursor: move;
  user-select: none;
}
.ecu-cwb__title {
  font-size: 14px;
  font-weight: 600;
  color: #e8c96a;
  letter-spacing: 0.02em;
}
.ecu-cwb__gold {
  font-size: 12px;
  color: #e8c96a;
  font-variant-numeric: tabular-nums;
  margin-left: auto;
}
.ecu-cwb__panes {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) 260px;
}
.ecu-cwb__left {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid #333;
}
.ecu-cwb__toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  background: #121212;
  border-bottom: 1px solid #2a2a2a;
  flex-wrap: wrap;
}
.ecu-cwb__search {
  flex: 1 1 160px;
  min-width: 120px;
  height: 28px;
  padding: 0 8px;
  background: #0a0a0a;
  border: 1px solid #444;
  border-radius: 2px;
  color: #eee;
  font-size: 12px;
  box-sizing: border-box;
}
.ecu-cwb__pillBtn {
  height: 28px;
  padding: 0 10px;
  background: #181818;
  border: 1px solid #3a3a3a;
  border-radius: 2px;
  color: #aaa;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}
.ecu-cwb__pillBtn.is-on {
  background: #241f12;
  border-color: #c9a227;
  color: #e8c96a;
}
.ecu-cwb__tableHead {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 82px 72px;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  background: #151515;
  border-bottom: 1px solid #2e2e2e;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #888;
}
.ecu-cwb__tableHead span:nth-child(3),
.ecu-cwb__tableHead span:nth-child(4) {
  text-align: right;
}
.ecu-cwb__table {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
}
.ecu-cwb__row {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 82px 72px;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  background: transparent;
  border: none;
  border-bottom: 1px solid #1b1b1b;
  color: #e4e4e4;
  cursor: pointer;
  text-align: left;
  font-size: 12px;
}
.ecu-cwb__row:hover {
  background: #1a1a1a;
}
.ecu-cwb__row.is-selected {
  background: #241f12;
}
.ecu-cwb__rowName {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
}
.ecu-cwb__rowNameText {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-cwb__key {
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: #777;
  flex-shrink: 0;
}
.ecu-cwb__rowQty {
  text-align: right;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.ecu-cwb__rowQty.is-bag { color: #7ee09e; font-weight: 600; }
.ecu-cwb__rowQty.is-bank { color: #8cb4e8; font-weight: 600; }
.ecu-cwb__rowQty.is-none { color: #687082; }
.ecu-cwb__rowCost {
  text-align: right;
  font-size: 11px;
  color: #c8b88a;
  font-variant-numeric: tabular-nums;
}
.ecu-cwb__detail {
  padding: 10px 12px;
  background: #141414;
  border-top: 1px solid #333;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ecu-cwb__detailTop {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.ecu-cwb__detailMeta {
  min-width: 140px;
  max-width: 190px;
}
.ecu-cwb__detailName {
  font-size: 14px;
  font-weight: 600;
  color: #f5f6f8;
}
.ecu-cwb__detailCost {
  font-size: 11px;
  color: #e8cf7a;
  margin-top: 2px;
}
.ecu-cwb__ings {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ecu-cwb__ingsHead,
.ecu-cwb__ingRow {
  display: grid;
  grid-template-columns: 14px 20px minmax(0, 1fr) 48px 54px 44px;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.ecu-cwb__ingsHead {
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #777;
  padding-bottom: 2px;
  border-bottom: 1px solid #262626;
}
.ecu-cwb__ingsHead span:nth-child(n+4),
.ecu-cwb__ingNum {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ecu-cwb__ingMark.is-ok { color: #7ee09e; }
.ecu-cwb__ingMark.is-miss { color: #f08888; }
.ecu-cwb__ingName {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}
.ecu-cwb__ingNameText {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-cwb__ingNum {
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.ecu-cwb__detailActs {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ecu-cwb__qtyInput {
  width: 52px;
  height: 28px;
  padding: 0 6px;
  background: #121318;
  border: 1px solid #484d5c;
  border-radius: 2px;
  color: #f5f6f8;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  box-sizing: border-box;
  -moz-appearance: textfield;
}
.ecu-cwb__qtyInput::-webkit-outer-spin-button,
.ecu-cwb__qtyInput::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.ecu-cwb__right {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #101116;
}
.ecu-cwb__qHead {
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 600;
  color: #f5de8a;
  border-bottom: 1px solid #2b2e36;
}
.ecu-cwb__qList {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ecu-cwb__qEmpty {
  padding: 16px 8px;
  text-align: center;
  color: #6e7688;
  font-size: 12px;
}
.ecu-cwb__qRow {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
  background: #171920;
  border: 1px solid #2b2e36;
  border-radius: 4px;
  font-size: 12px;
}
.ecu-cwb__qName {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-cwb__qQty {
  font-size: 11px;
  color: #f5de8a;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ecu-cwb__qDel {
  background: transparent;
  border: none;
  color: #8a92a4;
  cursor: pointer;
  font-size: 14px;
  padding: 0 4px;
}
.ecu-cwb__qDel:hover { color: #f08888; }
.ecu-cwb__qFoot {
  padding: 8px 10px;
  border-top: 1px solid #2b2e36;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ecu-cwb__qCost {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #c8b88a;
  font-variant-numeric: tabular-nums;
}
.ecu-cwb__qActs {
  display: flex;
  gap: 6px;
}
.ecu-cwb__btn {
  min-height: 28px;
  padding: 3px 10px;
  border-radius: 2px;
  border: 1px solid #484d5c;
  background: #1e212a;
  color: #e6e8ee;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.ecu-cwb__btn:hover:not(:disabled) { background: #282c38; }
.ecu-cwb__btn.is-primary {
  border-color: #a88934;
  background: #2b2412;
  color: #f5de8a;
}
.ecu-cwb__btn.is-primary:hover:not(:disabled) {
  background: #382f18;
  border-color: #d4b04a;
}
.ecu-cwb__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (max-width: 720px) {
  .ecu-cwb {
    width: 100vw;
    height: 94dvh;
    border-radius: 12px 12px 0 0;
  }
  .ecu-cwb-backdrop {
    align-items: flex-end;
  }
  .ecu-cwb__panes {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(0, 1fr) 170px;
  }
  .ecu-cwb__left {
    border-right: none;
    border-bottom: 1px solid #2b2e36;
  }
}
`;
  document.head.appendChild(style);
}

function fmtGold(n: number): string {
  if (!(n > 0)) return "Free";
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

function firstBagIngredientTitle(
  bagItems: Array<{ name?: string; level?: number; p?: string | null; l?: unknown } | null | undefined> | null | undefined,
  name: string,
  level?: number,
): string | null {
  if (!Array.isArray(bagItems)) return null;
  for (let i = 0; i < bagItems.length; i++) {
    const it = bagItems[i];
    if (!it || it.name !== name || it.l) continue;
    if (level != null && (it.level != null ? Number(it.level) : 0) !== level) continue;
    if (it.p != null && String(it.p).trim() !== "") return String(it.p).trim();
    return null;
  }
  return null;
}

function mountCleanIcon(
  name: string,
  size: number,
  level?: number,
  p?: string | null,
): HTMLSpanElement {
  const span = document.createElement("span");
  span.style.cssText = `display:inline-flex;flex-shrink:0;width:${size}px;height:${size}px;align-items:center;justify-content:center;`;
  span.innerHTML = itemInstanceHtml(name, {
    size,
    p: p != null ? String(p) : undefined,
    bare: true,
  });
  const badges = span.querySelectorAll(".iqui, .iuui");
  for (let i = 0; i < badges.length; i++) {
    (badges[i] as HTMLElement).style.display = "none";
  }
  const tipKey = nextItemCooltipKey(name);
  const tipH = itemCooltipHandlers(tipKey, () =>
    itemCooltipHtml({ name, level, p }),
  );
  span.addEventListener("mouseenter", tipH.onMouseEnter);
  span.addEventListener("mousemove", tipH.onMouseMove);
  span.addEventListener("mouseleave", tipH.onMouseLeave);
  return span;
}

function maxCraftableBag(offer: CraftFromBagOffer, gold: number): number {
  if (!offer.bagReady) return 0;
  let max = Number.POSITIVE_INFINITY;
  for (let i = 0; i < offer.ingredients.length; i++) {
    const ing = offer.ingredients[i];
    if (ing.need > 0) max = Math.min(max, Math.floor(ing.bagSlotHave / ing.need));
  }
  if (offer.cost > 0) max = Math.min(max, Math.floor(gold / offer.cost));
  return Number.isFinite(max) && max > 0 ? max : 0;
}

function maxCraftableTotal(offer: CraftFromBagOffer, gold: number): number {
  let max = Number.POSITIVE_INFINITY;
  for (let i = 0; i < offer.ingredients.length; i++) {
    const ing = offer.ingredients[i];
    if (ing.need > 0) {
      max = Math.min(max, Math.floor((ing.bagSlotHave + ing.bankHave) / ing.need));
    }
  }
  if (offer.cost > 0) max = Math.min(max, Math.floor(gold / offer.cost));
  return Number.isFinite(max) && max > 0 ? max : 0;
}

export function showCraftWorkbenchDialog(): void {
  if (activeWindow && activeWindow.isConnected) {
    activeWindow.remove();
    activeWindow = null;
    dismissItemCooltip();
    return;
  }
  ensureCss();
  const bagItems = observingBagItems();
  const gold = observingGold();
  let allOffers = listAllCraftOffers(bagItems, {
    G: getG(),
    gold,
    bankAgg: cachedBankAgg(),
  });

  let filterMode: FilterMode = "have";
  let searchQuery = "";
  let selectedOutput = allOffers[0]?.output || "";
  let qty = 1;
  const queue: QueueItem[] = [];

  const panel = document.createElement("div");
  panel.className = "ecu-cwb";
  activeWindow = panel;

  const close = () => {
    dismissItemCooltip();
    document.removeEventListener("keydown", onKey, true);
    panel.remove();
    if (activeWindow === panel) activeWindow = null;
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      close();
    }
  };
  document.addEventListener("keydown", onKey, true);

  // Header (draggable ECU titlebar)
  const head = document.createElement("div");
  head.className = "ecu-cwb__head";
  head.addEventListener("mousedown", (ev) => {
    if ((ev.target as HTMLElement)?.closest("button")) return;
    ev.preventDefault();
    const rect = panel.getBoundingClientRect();
    panel.style.transform = "none";
    panel.style.left = `${rect.left}px`;
    panel.style.top = `${rect.top}px`;
    const startX = ev.clientX - rect.left;
    const startY = ev.clientY - rect.top;
    const onMove = (me: MouseEvent) => {
      panel.style.left = `${Math.max(0, Math.min(window.innerWidth - 80, me.clientX - startX))}px`;
      panel.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, me.clientY - startY))}px`;
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });
  const titleEl = document.createElement("div");
  titleEl.className = "ecu-cwb__title";
  titleEl.textContent = "Crafting Workbench";
  const goldEl = document.createElement("div");
  goldEl.className = "ecu-cwb__gold";
  goldEl.textContent = `Gold: ${fmtGold(gold)}`;
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "ecu-cwb__btn";
  closeBtn.textContent = "Close";
  closeBtn.addEventListener("click", close);
  head.appendChild(titleEl);
  head.appendChild(goldEl);
  head.appendChild(closeBtn);
  panel.appendChild(head);

  // Two panes
  const panes = document.createElement("div");
  panes.className = "ecu-cwb__panes";
  const left = document.createElement("div");
  left.className = "ecu-cwb__left";
  const right = document.createElement("div");
  right.className = "ecu-cwb__right";
  panes.appendChild(left);
  panes.appendChild(right);
  panel.appendChild(panes);

  // Left toolbar
  const toolbar = document.createElement("div");
  toolbar.className = "ecu-cwb__toolbar";
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "ecu-cwb__search";
  searchInput.placeholder = "Search recipes…";
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    paint();
  });

  const makeFilterBtn = (mode: FilterMode, label: string) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ecu-cwb__pillBtn";
    b.textContent = label;
    b.addEventListener("click", () => {
      filterMode = mode;
      paint();
    });
    return { mode, btn: b };
  };
  const filterBtns = [
    makeFilterBtn("have", "Bag + Bank"),
    makeFilterBtn("bag", "In Bag"),
    makeFilterBtn("all", "All"),
  ];
  toolbar.appendChild(searchInput);
  for (const fb of filterBtns) toolbar.appendChild(fb.btn);
  left.appendChild(toolbar);

  const tableHead = document.createElement("div");
  tableHead.className = "ecu-cwb__tableHead";
  tableHead.innerHTML = `<span></span><span>Recipe Name</span><span>Craft</span><span>Cost</span>`;
  left.appendChild(tableHead);

  const tableEl = document.createElement("div");
  tableEl.className = "ecu-cwb__table";
  left.appendChild(tableEl);

  const detailEl = document.createElement("div");
  detailEl.className = "ecu-cwb__detail";
  left.appendChild(detailEl);

  // Right pane (Queue)
  const qHead = document.createElement("div");
  qHead.className = "ecu-cwb__qHead";
  qHead.textContent = "Crafting Queue";
  const qList = document.createElement("div");
  qList.className = "ecu-cwb__qList";
  const qFoot = document.createElement("div");
  qFoot.className = "ecu-cwb__qFoot";
  const qCostRow = document.createElement("div");
  qCostRow.className = "ecu-cwb__qCost";
  const qActs = document.createElement("div");
  qActs.className = "ecu-cwb__qActs";
  const craftQueueBtn = document.createElement("button");
  craftQueueBtn.type = "button";
  craftQueueBtn.className = "ecu-cwb__btn is-primary";
  craftQueueBtn.style.flex = "1";
  craftQueueBtn.textContent = "Craft Queue";
  const clearQueueBtn = document.createElement("button");
  clearQueueBtn.type = "button";
  clearQueueBtn.className = "ecu-cwb__btn";
  clearQueueBtn.textContent = "Clear";
  clearQueueBtn.addEventListener("click", () => {
    queue.length = 0;
    paint();
  });
  craftQueueBtn.addEventListener("click", () => {
    if (!queue.length) return;
    batchCraftQueueCommand(
      queue.map((q) => ({ output: q.offer.output, count: q.qty })),
      queue[0].offer.station,
    );
    close();
  });
  qActs.appendChild(craftQueueBtn);
  qActs.appendChild(clearQueueBtn);
  qFoot.appendChild(qCostRow);
  qFoot.appendChild(qActs);
  right.appendChild(qHead);
  right.appendChild(qList);
  right.appendChild(qFoot);

  const paint = () => {
    for (const fb of filterBtns) {
      fb.btn.classList.toggle("is-on", fb.mode === filterMode);
    }

    const filtered = allOffers.filter((o) => {
      if (filterMode === "bag" && !o.bagReady) return false;
      if (filterMode === "have" && !o.bagReady && !o.withdrawCanReady) return false;
      if (
        searchQuery &&
        !o.outputName.toLowerCase().includes(searchQuery) &&
        !o.output.toLowerCase().includes(searchQuery)
      ) {
        return false;
      }
      return true;
    });

    let selected =
      filtered.find((o) => o.output === selectedOutput) || filtered[0] || null;
    if (selected) selectedOutput = selected.output;

    // Render recipe table
    tableEl.innerHTML = "";
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "ecu-cwb__qEmpty";
      empty.textContent =
        filterMode === "all"
          ? "No recipes match your search."
          : "No craftable recipes found for this filter. Try 'All' or refresh Bank.";
      tableEl.appendChild(empty);
    } else {
      for (let i = 0; i < filtered.length; i++) {
        const o = filtered[i];
        const bagMax = maxCraftableBag(o, gold);
        const totMax = maxCraftableTotal(o, gold);
        const row = document.createElement("button");
        row.type = "button";
        row.className =
          "ecu-cwb__row" + (selected && o.output === selected.output ? " is-selected" : "");
        row.appendChild(mountCleanIcon(o.output, 24));
        const nm = document.createElement("span");
        nm.className = "ecu-cwb__rowName";
        const nmText = document.createElement("span");
        nmText.className = "ecu-cwb__rowNameText";
        nmText.textContent = o.outputName;
        const nmKey = document.createElement("span");
        nmKey.className = "ecu-cwb__key";
        nmKey.textContent = o.output;
        nm.appendChild(nmText);
        nm.appendChild(nmKey);
        const qCol = document.createElement("span");
        if (bagMax > 0) {
          qCol.className = "ecu-cwb__rowQty is-bag";
          qCol.textContent = `×${bagMax}`;
        } else if (totMax > 0) {
          qCol.className = "ecu-cwb__rowQty is-bank";
          qCol.textContent = `×${totMax} bank`;
        } else {
          qCol.className = "ecu-cwb__rowQty is-none";
          qCol.textContent = "—";
        }
        const cCol = document.createElement("span");
        cCol.className = "ecu-cwb__rowCost";
        cCol.textContent = fmtGold(o.cost);
        row.appendChild(nm);
        row.appendChild(qCol);
        row.appendChild(cCol);
        row.addEventListener("click", () => {
          selectedOutput = o.output;
          qty = 1;
          paint();
        });
        const rowTip = itemCooltipHandlers(nextItemCooltipKey(o.output), () =>
          itemCooltipHtml({ name: o.output }),
        );
        row.addEventListener("mouseenter", rowTip.onMouseEnter);
        row.addEventListener("mousemove", rowTip.onMouseMove);
        row.addEventListener("mouseleave", rowTip.onMouseLeave);
        tableEl.appendChild(row);
      }
    }

    // Render selected recipe detail
    detailEl.innerHTML = "";
    if (selected) {
      const offer = selected;
      const bagMax = maxCraftableBag(offer, gold);
      const canCraft = bagMax >= 1 && (offer.access.ok || !!offer.station);
      if (qty < 1) qty = 1;

      const liveBag = observingBagItems();
      const ingTitles: Array<string | null> = offer.ingredients.map((ing) =>
        firstBagIngredientTitle(liveBag, ing.name, ing.level),
      );
      const inheritedTitle = ingTitles.find((t) => t != null) || null;

      const top = document.createElement("div");
      top.className = "ecu-cwb__detailTop";
      top.appendChild(mountCleanIcon(offer.output, 40, undefined, inheritedTitle));
      const meta = document.createElement("div");
      meta.className = "ecu-cwb__detailMeta";
      const nm = document.createElement("div");
      nm.className = "ecu-cwb__detailName";
      nm.textContent = inheritedTitle
        ? itemInstanceLabel(offer.output, { p: inheritedTitle })
        : offer.outputName;
      const keyEl = document.createElement("div");
      keyEl.className = "ecu-cwb__key";
      keyEl.textContent = offer.output;
      const cst = document.createElement("div");
      cst.className = "ecu-cwb__detailCost";
      cst.textContent = `Cost: ${fmtGold(offer.cost * qty)}`;
      meta.appendChild(nm);
      meta.appendChild(keyEl);
      meta.appendChild(cst);
      top.appendChild(meta);

      const ings = document.createElement("div");
      ings.className = "ecu-cwb__ings";
      const ingsHead = document.createElement("div");
      ingsHead.className = "ecu-cwb__ingsHead";
      ingsHead.innerHTML = `<span></span><span></span><span>Ingredient</span><span>Bag</span><span>Bank</span><span>Need</span>`;
      ings.appendChild(ingsHead);

      for (let i = 0; i < offer.ingredients.length; i++) {
        const ing = offer.ingredients[i];
        const ingTitle = ingTitles[i];
        const needTot = ing.need * qty;
        const okBag = ing.bagSlotHave >= needTot;
        const okAll = ing.bagSlotHave + ing.bankHave >= needTot;
        const r = document.createElement("div");
        r.className = "ecu-cwb__ingRow";
        const mk = document.createElement("span");
        mk.className = "ecu-cwb__ingMark " + (okBag ? "is-ok" : "is-miss");
        mk.textContent = okBag ? "✓" : "✗";
        r.appendChild(mk);
        r.appendChild(mountCleanIcon(ing.name, 18, ing.level, ingTitle));
        const iname = document.createElement("span");
        iname.className = "ecu-cwb__ingName";
        const inameText = document.createElement("span");
        inameText.className = "ecu-cwb__ingNameText";
        inameText.textContent = itemInstanceLabel(ing.name, {
          level: ing.level != null && ing.level > 0 ? ing.level : undefined,
          p: ingTitle ?? undefined,
        });
        const inameKey = document.createElement("span");
        inameKey.className = "ecu-cwb__key";
        inameKey.textContent = ing.name;
        iname.appendChild(inameText);
        iname.appendChild(inameKey);
        const bagCol = document.createElement("span");
        bagCol.className = "ecu-cwb__ingNum";
        bagCol.style.color = okBag ? "#7ee09e" : "#f08888";
        bagCol.textContent = String(ing.bagSlotHave);

        const bankCol = document.createElement("span");
        bankCol.className = "ecu-cwb__ingNum";
        bankCol.style.color = ing.bankHave > 0 ? (okAll ? "#8cb4e8" : "#aaa") : "#555";
        bankCol.textContent = ing.bankHave > 0 ? String(ing.bankHave) : "—";

        const needCol = document.createElement("span");
        needCol.className = "ecu-cwb__ingNum";
        needCol.style.color = "#ccc";
        needCol.textContent = String(needTot);

        r.appendChild(iname);
        r.appendChild(bagCol);
        r.appendChild(bankCol);
        r.appendChild(needCol);
        ings.appendChild(r);
      }
      top.appendChild(ings);
      detailEl.appendChild(top);

      const acts = document.createElement("div");
      acts.className = "ecu-cwb__detailActs";
      const craftAllBtn = document.createElement("button");
      craftAllBtn.type = "button";
      craftAllBtn.className = "ecu-cwb__btn is-primary";
      craftAllBtn.disabled = !canCraft;
      craftAllBtn.textContent = canCraft ? `Craft All (${bagMax})` : "Craft All";
      craftAllBtn.addEventListener("click", () => {
        if (!canCraft) return;
        batchAutoCraftCommand(offer.output, bagMax, offer.station);
        close();
      });

      const qIn = document.createElement("input");
      qIn.type = "number";
      qIn.min = "1";
      qIn.value = String(qty);
      qIn.className = "ecu-cwb__qtyInput";
      qIn.addEventListener("input", () => {
        const n = Number(qIn.value) | 0;
        if (n >= 1) {
          qty = n;
          paint();
        }
      });

      const craftBtn = document.createElement("button");
      craftBtn.type = "button";
      craftBtn.className = "ecu-cwb__btn is-primary";
      craftBtn.disabled = !canCraft;
      craftBtn.textContent = canCraft ? `Craft (${Math.min(qty, bagMax)})` : "Craft";
      craftBtn.addEventListener("click", () => {
        if (!canCraft) return;
        batchAutoCraftCommand(offer.output, Math.min(qty, bagMax), offer.station);
        close();
      });

      const queueBtn = document.createElement("button");
      queueBtn.type = "button";
      queueBtn.className = "ecu-cwb__btn";
      queueBtn.textContent = "+ Queue";
      queueBtn.addEventListener("click", () => {
        const existing = queue.find((q) => q.offer.output === offer.output);
        if (existing) existing.qty += qty;
        else queue.push({ offer, qty });
        paint();
      });

      acts.appendChild(craftAllBtn);
      acts.appendChild(qIn);
      acts.appendChild(craftBtn);
      acts.appendChild(queueBtn);

      if (offer.withdrawCanReady) {
        const wdBtn = document.createElement("button");
        wdBtn.type = "button";
        wdBtn.className = "ecu-cwb__btn";
        wdBtn.textContent = "Withdraw mats";
        wdBtn.addEventListener("click", () => {
          withdrawCraftIngredientsCommand(offer);
          close();
        });
        acts.appendChild(wdBtn);
      }
      detailEl.appendChild(acts);
    }

    // Render Queue
    qList.innerHTML = "";
    let totalCost = 0;
    if (!queue.length) {
      const empty = document.createElement("div");
      empty.className = "ecu-cwb__qEmpty";
      empty.textContent = "Queue recipes to craft them in one batch.";
      qList.appendChild(empty);
    } else {
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        totalCost += item.offer.cost * item.qty;
        const qr = document.createElement("div");
        qr.className = "ecu-cwb__qRow";
        qr.appendChild(mountCleanIcon(item.offer.output, 20));
        const qn = document.createElement("span");
        qn.className = "ecu-cwb__qName";
        qn.textContent = item.offer.outputName;
        const qq = document.createElement("span");
        qq.className = "ecu-cwb__qQty";
        qq.textContent = `×${item.qty}`;
        const qd = document.createElement("button");
        qd.type = "button";
        qd.className = "ecu-cwb__qDel";
        qd.textContent = "×";
        qd.addEventListener("click", () => {
          queue.splice(i, 1);
          paint();
        });
        qr.appendChild(qn);
        qr.appendChild(qq);
        qr.appendChild(qd);
        qList.appendChild(qr);
      }
    }
    qCostRow.innerHTML = `<span>Estimated Cost</span><span>${fmtGold(totalCost)}</span>`;
    craftQueueBtn.disabled = queue.length === 0;
    clearQueueBtn.disabled = queue.length === 0;
  };

  paint();
  document.body.appendChild(panel);

  // Hydrate bank snapshot so bank-craftable recipes appear even if Bank hasn't been opened yet.
  void ensureBankSnapshot().then(() => {
    if (!panel.isConnected) return;
    allOffers = listAllCraftOffers(observingBagItems(), {
      G: getG(),
      gold: observingGold(),
      bankAgg: cachedBankAgg(),
    });
    paint();
  });
}
