/**
 * Overlay harness chrome focus — hide HUD noise while probing world / SCT.
 * Seeded into localStorage before ECU boots; body class covers non-closable panels.
 */

import {
  CLOSABLE_PANEL_IDS,
  type ClosablePanelId,
  type PanelVisibleMap,
} from "../../src/lib/panelCatalog";

export type ChromeFocus = "full" | "combat" | "world";

export const CHROME_FOCUS_IDS: readonly ChromeFocus[] = [
  "full",
  "combat",
  "world",
];

export const CHROME_FOCUS_LABELS: Record<ChromeFocus, string> = {
  full: "Full HUD",
  combat: "Combat",
  world: "World",
};

/** Guided-tour ids — keep in sync with tourCatalog GUIDED_TOURS. */
const OVERLAY_TOUR_IDS = [
  "intro",
  "layout",
  "meters",
  "meter-toolbar",
  "combat",
  "coop",
  "paperdoll-v2",
  "market",
  "bank",
  "buff-info",
] as const;

/** Closable panels kept on for Combat focus. */
const COMBAT_KEEP: ReadonlySet<ClosablePanelId> = new Set([
  "playerFrame",
  "targetFrame",
  "bossBar",
  "threat",
  "minimap",
]);

/** Today's overlay seed — instance / ability chrome on for Full. */
const FULL_FORCE_ON: ReadonlySet<ClosablePanelId> = new Set([
  "instance",
  "instanceRun",
  "abilityTimeline",
  "abilityTimelineBigIcon",
  "abilityTimelineHighlight",
  "bossBar",
]);

const BODY_CLASS: Record<ChromeFocus, string> = {
  full: "ecu-chrome-full",
  combat: "ecu-chrome-combat",
  world: "ecu-chrome-world",
};

/**
 * World: blanket-hide Comm panels + stock chrome (canvas stays).
 * Combat: hide info chrome that isn't combat frames / enemies / boss.
 */
export const WORLD_HIDE_CSS = `
body.ecu-chrome-world #comm-ui .comm-pos-panel,
body.ecu-chrome-world #bottom,
body.ecu-chrome-world #progressui,
body.ecu-chrome-world #topmid,
body.ecu-chrome-world #topleftcorner,
body.ecu-chrome-world .ecu-meter-shell,
body.ecu-chrome-world .ecu-dock-rail {
  visibility: hidden !important;
  pointer-events: none !important;
}
body.ecu-chrome-combat .comm-pos-serverInfo,
body.ecu-chrome-combat .comm-pos-mapInfo,
body.ecu-chrome-combat .comm-pos-paperdoll,
body.ecu-chrome-combat .comm-pos-buffInfo,
body.ecu-chrome-combat .comm-pos-itemInfo,
body.ecu-chrome-combat .comm-pos-toggles,
body.ecu-chrome-combat .comm-pos-players {
  visibility: hidden !important;
  pointer-events: none !important;
}
`;

export function isChromeFocus(value: string | null | undefined): value is ChromeFocus {
  return value === "full" || value === "combat" || value === "world";
}

export function readChromeFocusFromUrl(
  search = typeof window !== "undefined" ? window.location.search : "",
): ChromeFocus {
  const raw = new URLSearchParams(search).get("chrome");
  return isChromeFocus(raw) ? raw : "full";
}

export function panelVisibleForChrome(focus: ChromeFocus): PanelVisibleMap {
  const out: PanelVisibleMap = {};
  if (focus === "world") {
    for (let i = 0; i < CLOSABLE_PANEL_IDS.length; i++) {
      out[CLOSABLE_PANEL_IDS[i]] = false;
    }
    return out;
  }
  if (focus === "combat") {
    for (let i = 0; i < CLOSABLE_PANEL_IDS.length; i++) {
      const id = CLOSABLE_PANEL_IDS[i];
      out[id] = COMBAT_KEEP.has(id);
    }
    return out;
  }
  for (let i = 0; i < CLOSABLE_PANEL_IDS.length; i++) {
    const id = CLOSABLE_PANEL_IDS[i];
    if (FULL_FORCE_ON.has(id)) out[id] = true;
  }
  return out;
}

export function metersHiddenForChrome(focus: ChromeFocus): boolean {
  return focus !== "full";
}

export function toursCompletedForOverlay(): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (let i = 0; i < OVERLAY_TOUR_IDS.length; i++) {
    out[OVERLAY_TOUR_IDS[i]] = true;
  }
  return out;
}

export function chromeFocusBodyClass(focus: ChromeFocus): string {
  return BODY_CLASS[focus];
}

export function applyChromeFocusClass(
  doc: Document,
  focus: ChromeFocus = readChromeFocusFromUrl(),
): void {
  const body = doc.body;
  if (!body) return;
  const keys = Object.keys(BODY_CLASS) as ChromeFocus[];
  for (let i = 0; i < keys.length; i++) {
    body.classList.remove(BODY_CLASS[keys[i]]);
  }
  body.classList.add(BODY_CLASS[focus]);
}

/** Write `?chrome=` and reload so hostStub can re-seed before ECU mounts. */
export function setChromeFocusAndReload(focus: ChromeFocus): void {
  const next = new URL(window.location.href);
  if (focus === "full") next.searchParams.delete("chrome");
  else next.searchParams.set("chrome", focus);
  window.location.href = next.pathname + next.search + next.hash;
}
