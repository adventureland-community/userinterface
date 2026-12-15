/**
 * Travel & Control ECU window (non-modal, draggable, desktop & mobile).
 * Inspired by adventureland_mongodb `feature/travel-ui`:
 * Tabs for Quick/Doors, Maps, NPCs, and Monsters + Town / Stop controls.
 */

import { getG, getObserving } from "../../host/al";
import {
  installWorldClickMove,
  isClickMoveEnabled,
  listCurrentMapDoors,
  setClickMoveEnabled,
  stopMoveCommand,
  travelToCoordsCommand,
  travelToMapCommand,
  useTownCommand,
} from "../../host/travelCommands";
import { findNpcCoords, upgradeStation } from "../../lib/stationAccess";
import { monsterIconHtml, skinSheetHtml } from "../../lib/gameIcon";

type TravelTab = "quick" | "maps" | "npcs" | "monsters";

const FAV_STORAGE_KEY = "ecu_travel_favorites_v1";

function loadFavorites(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveFavorites(favs: Set<string>): void {
  try {
    window.localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(Array.from(favs)));
  } catch {
    /* ignore storage errors */
  }
}

let cssInjected = false;
let activeWindow: HTMLDivElement | null = null;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-travel-menu-css";
  style.textContent = `
.ecu-trv {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 9500;
  width: min(540px, 95vw);
  height: min(560px, 86vh);
  display: flex;
  flex-direction: column;
  background: #0e0e0e;
  border: 2px solid #555;
  border-radius: 2px;
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.88);
  color: #e8e8e8;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
}
.ecu-trv * {
  scrollbar-width: thin;
  scrollbar-color: #3a3a3a #111;
}
.ecu-trv__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: #161616;
  border-bottom: 1px solid #333;
  cursor: move;
  user-select: none;
}
.ecu-trv__title {
  font-size: 14px;
  font-weight: 600;
  color: #e8c96a;
}
.ecu-trv__pos {
  font-size: 11px;
  color: #888;
  font-variant-numeric: tabular-nums;
  margin-left: 8px;
}
.ecu-trv__topBar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #121212;
  border-bottom: 1px solid #2a2a2a;
  flex-wrap: wrap;
}
.ecu-trv__search {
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
.ecu-trv__tabs {
  display: flex;
  gap: 4px;
  padding: 6px 10px;
  background: #141414;
  border-bottom: 1px solid #2a2a2a;
}
.ecu-trv__tab {
  height: 26px;
  padding: 0 10px;
  background: #1a1a1a;
  border: 1px solid #383838;
  border-radius: 2px;
  color: #aaa;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.ecu-trv__tab.is-on {
  background: #241f12;
  border-color: #c9a227;
  color: #e8c96a;
}
.ecu-trv__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ecu-trv__secLabel {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #888;
  margin-bottom: 5px;
}
.ecu-trv__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 5px;
}
.ecu-trv__btn {
  min-height: 30px;
  padding: 4px 8px;
  background: #171717;
  border: 1px solid #333;
  border-radius: 2px;
  color: #e4e4e4;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  overflow: hidden;
}
.ecu-trv__btnIco {
  display: inline-flex;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.ecu-trv__btn:hover {
  background: #222;
  border-color: #666;
}
.ecu-trv__btnText {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ecu-trv__btnSub {
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: #777;
  flex-shrink: 0;
}
.ecu-trv__star {
  flex-shrink: 0;
  background: transparent;
  border: none;
  color: #555;
  font-size: 13px;
  line-height: 1;
  padding: 0 2px;
  cursor: pointer;
}
.ecu-trv__star:hover {
  color: #c9a227;
}
.ecu-trv__star.is-on {
  color: #f5de8a;
}
.ecu-trv__btn.is-accent {
  border-color: #7a6830;
  background: #221e14;
  color: #e8c96a;
  justify-content: center;
}
.ecu-trv__btn.is-danger {
  border-color: #7a3b3b;
  background: #241414;
  color: #f09e9e;
  justify-content: center;
}
@media (max-width: 640px) {
  .ecu-trv {
    width: 100vw;
    height: 88dvh;
    top: auto;
    bottom: 0;
    left: 0;
    transform: none;
    border-radius: 10px 10px 0 0;
  }
  .ecu-trv__btn {
    min-height: 40px;
  }
}
`;
  document.head.appendChild(style);
}

export function showTravelMenuDialog(): void {
  if (activeWindow && activeWindow.isConnected) {
    activeWindow.remove();
    activeWindow = null;
    return;
  }
  ensureCss();
  installWorldClickMove();
  const obs = getObserving();
  const G = getG();

  let activeTab: TravelTab = "quick";
  const favorites = loadFavorites();
  const toggleFav = (favId: string) => {
    if (favorites.has(favId)) favorites.delete(favId);
    else favorites.add(favId);
    saveFavorites(favorites);
    paint();
  };

  const panel = document.createElement("div");
  panel.className = "ecu-trv";
  activeWindow = panel;

  const close = () => {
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

  // Draggable header
  const head = document.createElement("div");
  head.className = "ecu-trv__head";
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

  const leftHead = document.createElement("div");
  const titleEl = document.createElement("span");
  titleEl.className = "ecu-trv__title";
  titleEl.textContent = "Travel";
  const posEl = document.createElement("span");
  posEl.className = "ecu-trv__pos";
  posEl.textContent =
    obs && obs.map
      ? `${obs.map} (${Math.round(Number(obs.x) || 0)}, ${Math.round(Number(obs.y) || 0)})`
      : "";
  leftHead.appendChild(titleEl);
  leftHead.appendChild(posEl);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "ecu-trv__btn";
  closeBtn.textContent = "Close";
  closeBtn.addEventListener("click", close);
  head.appendChild(leftHead);
  head.appendChild(closeBtn);
  panel.appendChild(head);

  // Top bar: Town | Stop | Search
  const topBar = document.createElement("div");
  topBar.className = "ecu-trv__topBar";
  const townBtn = document.createElement("button");
  townBtn.type = "button";
  townBtn.className = "ecu-trv__btn is-accent";
  townBtn.textContent = "Town";
  townBtn.addEventListener("click", () => {
    useTownCommand();
    close();
  });
  const stopBtn = document.createElement("button");
  stopBtn.type = "button";
  stopBtn.className = "ecu-trv__btn is-danger";
  stopBtn.textContent = "Stop";
  stopBtn.addEventListener("click", () => {
    stopMoveCommand();
  });
  const clickMoveBtn = document.createElement("button");
  clickMoveBtn.type = "button";
  const syncClickMoveBtn = () => {
    const on = isClickMoveEnabled();
    clickMoveBtn.className = "ecu-trv__btn" + (on ? " is-accent" : "");
    clickMoveBtn.textContent = on ? "Click-Move: ON" : "Click-Move: OFF";
    clickMoveBtn.title =
      "When ON, left-clicking the map moves your character (or enters a door). Shift+Click always works.";
  };
  syncClickMoveBtn();
  clickMoveBtn.addEventListener("click", () => {
    setClickMoveEnabled(!isClickMoveEnabled());
    syncClickMoveBtn();
  });
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "ecu-trv__search";
  searchInput.placeholder = "Search maps, NPCs, monsters…";
  topBar.appendChild(townBtn);
  topBar.appendChild(stopBtn);
  topBar.appendChild(clickMoveBtn);
  topBar.appendChild(searchInput);
  panel.appendChild(topBar);

  // Tabs
  const tabsBar = document.createElement("div");
  tabsBar.className = "ecu-trv__tabs";
  const tabDefs: Array<{ id: TravelTab; label: string }> = [
    { id: "quick", label: "Quick & Doors" },
    { id: "maps", label: "Maps" },
    { id: "npcs", label: "NPCs" },
    { id: "monsters", label: "Monsters" },
  ];
  const tabBtns = tabDefs.map((td) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ecu-trv__tab";
    b.textContent = td.label;
    b.addEventListener("click", () => {
      activeTab = td.id;
      paint();
    });
    tabsBar.appendChild(b);
    return { id: td.id, btn: b };
  });
  panel.appendChild(tabsBar);

  const body = document.createElement("div");
  body.className = "ecu-trv__body";
  panel.appendChild(body);

  // Data preparation
  const { map: curMap, doors } = listCurrentMapDoors();
  const uniqueDoorMaps = Array.from(new Set(doors.map((d) => d.toMap)));

  const quickPlaces: Array<{ label: string; sub: string; run: () => void }> = [
    { label: "Main", sub: "main", run: () => travelToMapCommand("main", "Main") },
    {
      label: "Upgrade / Cmp",
      sub: "main",
      run: () => {
        const st = upgradeStation(G);
        if (st) travelToCoordsCommand(st, "Upgrade Shrine");
        else travelToMapCommand("main", "Upgrade Shrine");
      },
    },
    { label: "Bank", sub: "bank", run: () => travelToMapCommand("bank", "Bank") },
    { label: "Bank Basement", sub: "bank_b", run: () => travelToMapCommand("bank_b", "Bank Basement") },
    { label: "Bank Underground", sub: "bank_u", run: () => travelToMapCommand("bank_u", "Bank Underground") },
    {
      label: "Scrolls",
      sub: "npc",
      run: () => {
        const st = findNpcCoords("scrolls", G);
        if (st) travelToCoordsCommand(st, "Scrolls");
        else travelToMapCommand("main", "Scrolls");
      },
    },
    {
      label: "Ponty",
      sub: "npc",
      run: () => {
        const st = findNpcCoords("secondhands", G);
        if (st) travelToCoordsCommand(st, "Ponty");
        else travelToMapCommand("main", "Ponty");
      },
    },
    {
      label: "Exchange",
      sub: "npc",
      run: () => {
        const st = findNpcCoords("exchange", G);
        if (st) travelToCoordsCommand(st, "Exchange");
        else travelToMapCommand("main", "Exchange");
      },
    },
    {
      label: "Craftsman",
      sub: "npc",
      run: () => {
        const st = findNpcCoords("craftsman", G);
        if (st) travelToCoordsCommand(st, "Craftsman");
        else travelToMapCommand("main", "Craftsman");
      },
    },
  ];

  const allMaps: Array<{ id: string; name: string }> = [];
  const allNpcs: Array<{ id: string; name: string; skin?: string; map: string; x: number; y: number }> = [];
  const allMonsters: Array<{ id: string; name: string; map: string; x: number; y: number }> = [];
  if (G && G.maps) {
    const mapKeys = Object.keys(G.maps).sort();
    const seenNpc = new Set<string>();
    const seenMon = new Set<string>();
    for (let i = 0; i < mapKeys.length; i++) {
      const mId = mapKeys[i];
      const m = G.maps[mId] as {
        name?: string;
        ignore?: boolean;
        npcs?: Array<{ id?: string; position?: number[] }>;
        monsters?: Array<{ type?: string; boundary?: number[]; boundaries?: number[][] }>;
      };
      if (!m || m.ignore) continue;
      allMaps.push({ id: mId, name: m.name || mId });
      if (Array.isArray(m.npcs)) {
        for (const n of m.npcs) {
          if (!n || !n.id || !Array.isArray(n.position) || n.position.length < 2) continue;
          const k = `${n.id}@${mId}`;
          if (seenNpc.has(k)) continue;
          seenNpc.add(k);
          const npcDef = (G as { npcs?: Record<string, { name?: string; skin?: string }> }).npcs?.[n.id];
          allNpcs.push({
            id: n.id,
            name: npcDef?.name || n.id,
            skin: npcDef?.skin,
            map: mId,
            x: Number(n.position[0]) || 0,
            y: Number(n.position[1]) || 0,
          });
        }
      }
      if (Array.isArray(m.monsters)) {
        for (const mon of m.monsters) {
          if (!mon || !mon.type) continue;
          const b = mon.boundary || (Array.isArray(mon.boundaries) ? mon.boundaries[0] : null);
          if (!Array.isArray(b) || b.length < 4) continue;
          const k = `${mon.type}@${mId}`;
          if (seenMon.has(k)) continue;
          seenMon.add(k);
          const mDef = (G as { monsters?: Record<string, { name?: string }> }).monsters?.[mon.type];
          allMonsters.push({
            id: mon.type,
            name: mDef?.name || mon.type,
            map: mId,
            x: Math.round((Number(b[0]) + Number(b[2])) / 2),
            y: Math.round((Number(b[1]) + Number(b[3])) / 2),
          });
        }
      }
    }
    allNpcs.sort((a, b) => a.name.localeCompare(b.name));
    allMonsters.sort((a, b) => a.name.localeCompare(b.name));
  }

  const renderSection = (
    heading: string,
    items: Array<{
      favId?: string;
      label: string;
      sub?: string;
      iconHtml?: string;
      run: () => void;
    }>,
  ) => {
    if (!items.length) return;
    const sec = document.createElement("div");
    const lbl = document.createElement("div");
    lbl.className = "ecu-trv__secLabel";
    lbl.textContent = heading;
    const grid = document.createElement("div");
    grid.className = "ecu-trv__grid";
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ecu-trv__btn";
      b.title = it.sub ? `${it.label} (${it.sub})` : it.label;
      if (it.iconHtml) {
        const ico = document.createElement("span");
        ico.className = "ecu-trv__btnIco";
        ico.innerHTML = it.iconHtml;
        b.appendChild(ico);
      }
      const t = document.createElement("span");
      t.className = "ecu-trv__btnText";
      t.textContent = it.label;
      b.appendChild(t);
      if (it.sub) {
        const s = document.createElement("span");
        s.className = "ecu-trv__btnSub";
        s.textContent = it.sub;
        b.appendChild(s);
      }
      if (it.favId) {
        const isFav = favorites.has(it.favId);
        const star = document.createElement("span");
        star.className = "ecu-trv__star" + (isFav ? " is-on" : "");
        star.textContent = isFav ? "★" : "☆";
        star.title = isFav ? "Remove favorite" : "Add to favorites";
        star.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          toggleFav(it.favId!);
        });
        b.appendChild(star);
      }
      b.addEventListener("click", () => {
        it.run();
        close();
      });
      grid.appendChild(b);
    }
    sec.appendChild(lbl);
    sec.appendChild(grid);
    body.appendChild(sec);
  };

  const paint = () => {
    for (const tb of tabBtns) tb.btn.classList.toggle("is-on", tb.id === activeTab);
    const q = searchInput.value.trim().toLowerCase();
    body.innerHTML = "";

    const allFavEntries = [
      ...allMaps.map((m) => ({
        favId: `map:${m.id}`,
        label: m.name,
        sub: m.id,
        iconHtml: undefined as string | undefined,
        run: () => travelToMapCommand(m.id, m.name),
      })),
      ...allNpcs.map((n) => ({
        favId: `npc:${n.id}@${n.map}`,
        label: n.name,
        sub: n.map,
        iconHtml: n.skin ? skinSheetHtml(n.skin, 24) : undefined,
        run: () => travelToCoordsCommand({ map: n.map, x: n.x, y: n.y }, n.name),
      })),
      ...allMonsters.map((m) => ({
        favId: `mon:${m.id}@${m.map}`,
        label: m.name,
        sub: m.map,
        iconHtml: monsterIconHtml(m.id, 24),
        run: () => travelToCoordsCommand({ map: m.map, x: m.x, y: m.y }, m.name),
      })),
    ];

    if (activeTab === "quick" || q) {
      const favItems = allFavEntries.filter(
        (e) =>
          favorites.has(e.favId) &&
          (!q ||
            e.label.toLowerCase().includes(q) ||
            (e.sub && e.sub.toLowerCase().includes(q))),
      );
      renderSection("Favorites", favItems);

      const doorItems = uniqueDoorMaps
        .filter((m) => !q || m.toLowerCase().includes(q))
        .map((m) => ({
          label: `→ ${m}`,
          run: () => travelToMapCommand(m, m),
        }));
      renderSection(curMap ? `Doors on ${curMap}` : "Doors", doorItems);

      const quickFiltered = quickPlaces.filter(
        (p) => !q || p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q),
      );
      renderSection("Quick Destinations", quickFiltered);
    }

    if (activeTab === "maps" || q) {
      const mapItems = allMaps
        .filter((m) => !q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q))
        .map((m) => ({
          favId: `map:${m.id}`,
          label: m.name,
          sub: m.id,
          run: () => travelToMapCommand(m.id, m.name),
        }));
      renderSection("Maps", mapItems);
    }

    if (activeTab === "npcs" || q) {
      const npcItems = allNpcs
        .filter(
          (n) =>
            !q ||
            n.name.toLowerCase().includes(q) ||
            n.id.toLowerCase().includes(q) ||
            n.map.toLowerCase().includes(q),
        )
        .slice(0, q ? 40 : 120)
        .map((n) => ({
          favId: `npc:${n.id}@${n.map}`,
          label: n.name,
          sub: n.map,
          iconHtml: n.skin ? skinSheetHtml(n.skin, 24) : undefined,
          run: () => travelToCoordsCommand({ map: n.map, x: n.x, y: n.y }, n.name),
        }));
      renderSection("NPCs", npcItems);
    }

    if (activeTab === "monsters" || q) {
      const monItems = allMonsters
        .filter(
          (m) =>
            !q ||
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            m.map.toLowerCase().includes(q),
        )
        .slice(0, q ? 40 : 150)
        .map((m) => ({
          favId: `mon:${m.id}@${m.map}`,
          label: m.name,
          sub: m.map,
          iconHtml: monsterIconHtml(m.id, 24),
          run: () => travelToCoordsCommand({ map: m.map, x: m.x, y: m.y }, m.name),
        }));
      renderSection("Monsters", monItems);
    }
  };

  searchInput.addEventListener("input", paint);
  paint();
  document.body.appendChild(panel);
}
