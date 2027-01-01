import { getReact, e } from "../../host/react";
import {
  attachInventoryToMount,
  ensureInventoryHost,
  getBagRefreshKind,
  getBagSyncedAt,
  getBagSyncedName,
  hasObservingInventorySnapshot,
  isBagGridStale,
  isBagRefreshing,
  isInventoryOpen,
  refreshInventoryItemTitles,
  refreshObservedInventory,
  subscribeBagSync,
  subscribeInventory,
} from "../../host/inventory";
import {
  isObserverCommandPending,
  subscribeObserverCommandPending,
} from "../../host/observerCommandPending";
import {
  BAG_FRAME_HEIGHT,
  BAG_FRAME_WIDTH,
  BAG_SYNC_CHROME_HEIGHT,
} from "../../lib/frameSizes";
import { PIXEL_TEXT, TYPE } from "../../lib/typeScale";
import { resolveCommPhoneUi } from "../../lib/viewport";
import { installBagDragDrop } from "../bag/bagDragDrop";
import { installBagItemCooltip } from "../bag/bagItemCooltip";
import { installBagItemContextMenu } from "../bag/bagItemContextMenu";
import "../bag/registerBagMenuProviders";
import {
  bagSortCommand,
  getBagSortProgress,
  isBagSortRunning,
} from "../../host/bagSortCommands";
import {
  openCompoundDialogForOffer,
  openUpgradeDialogForOffer,
} from "../../host/stationBagMenuActions";
import { getG, observingBagItems } from "../../host/stationCommands";
import {
  listReadyBagShrineCandidates,
  type BagShrineCandidates,
} from "../../lib/bagUpgradeCompound";
import { showCraftWorkbenchDialog } from "../bag/craftWorkbenchDialog";
import { isBankMap } from "../../lib/stationAccess";
import { itemInstanceLabel } from "../../lib/gameIcon";
import { ItemInstance } from "../chrome/ItemInstance";
import { getObserving, getObservingId } from "../../host/al";
import { openPhoneObserve } from "../../host/phoneTourChrome";
import { canEditObservedBag } from "../../host/gearObserved";
import { PanelExpandButton } from "../chrome/panelExpandControl";
import { usePhoneShellExpand } from "../chrome/usePhoneShellExpand";
import { ensureBagPanelCss } from "./bagPanelCss";

const HOST_ID = "bottomleftcorner";

/**
 * AL item_container outer footprint: content (40+2*3) + 2px border → 50
 * with box-sizing border-box, plus margin 2px each side → 54.
 */
const BAG_SLOT_BOX = 50;
const BAG_SLOT_MARGIN = 2;
const BAG_COLS = 7;
const BAG_ROWS = 6;

export type BagPanelProps = {
  /** When true and inventory is closed, reserve open-bag footprint. */
  layoutEdit?: boolean;
  /** Bumps when nearby buy orders change — re-stamps bag badges. */
  tradeRevision?: number;
  /** Restore saved frame size after leaving expand mode. */
  onFrameSizeRestore?: (size: { w: number; h: number }) => void;
  /** Phone swipe-down closes the bag panel. */
  onRequestClose?: () => void;
  /** CommUI resolved profile — prefer over raw window size. */
  phoneUi?: boolean;
};

/** Live relative age from bagSyncedAt (ticked while bag chrome is open). */
export function formatBagSyncedLabel(syncedAt: number, now: number): string {
  const ageSec = Math.floor(Math.max(0, now - syncedAt) / 1000);
  if (ageSec < 15) return "Synced just now";
  if (ageSec < 60) return `Synced ${ageSec}s ago`;
  if (ageSec < 3600) {
    const m = Math.max(1, Math.floor(ageSec / 60));
    return `Synced ${m}m ago`;
  }
  const h = Math.floor(ageSec / 3600);
  return `Synced ${h}h ago`;
}

function BagDummy(): any {
  const rows: any[] = [];
  for (let r = 0; r < BAG_ROWS; r++) {
    const cells: any[] = [];
    for (let c = 0; c < BAG_COLS; c++) {
      cells.push(
        e("div", {
          key: `b${r}-${c}`,
          style: {
            width: BAG_SLOT_BOX,
            height: BAG_SLOT_BOX,
            background: "#000",
            border: "2px solid #444",
            boxSizing: "border-box",
            margin: BAG_SLOT_MARGIN,
          },
        }),
      );
    }
    rows.push(
      e(
        "div",
        {
          key: `br${r}`,
          style: {
            display: "flex",
            flexDirection: "row",
            flexWrap: "nowrap",
            lineHeight: 0,
          },
        },
        ...cells,
      ),
    );
  }

  return e(
    "div",
    {
      className: "comm-bag-dummy",
      style: {
        width: BAG_FRAME_WIDTH,
        height: BAG_FRAME_HEIGHT,
        minWidth: BAG_FRAME_WIDTH,
        minHeight: BAG_FRAME_HEIGHT,
        boxSizing: "border-box",
        background: "black",
        border: "5px solid gray",
        padding: "2px",
        opacity: 0.78,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      },
    },
    e(
      "div",
      {
        style: {
          padding: "4px",
          fontSize: TYPE.body,
          color: "gold",
          flexShrink: 0,
          ...PIXEL_TEXT,
        },
      },
      "GOLD: —",
    ),
    e("div", {
      style: {
        borderBottom: "5px solid gray",
        marginBottom: "2px",
        marginLeft: "-5px",
        marginRight: "-5px",
        flexShrink: 0,
      },
    }),
    e(
      "div",
      {
        style: {
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
        },
      },
      ...rows,
    ),
  );
}

function BagSyncChrome(props: {
  syncedAt: number | null;
  syncedName: string | null;
  gridStale: boolean;
  refreshing: boolean;
  refreshKind: "server" | "local" | null;
  hasSnapshot: boolean;
  commandPending: boolean;
  canSort: boolean;
  sortRunning: boolean;
  onSort?: () => void;
  shrineCandidates: BagShrineCandidates;
  inBank: boolean;
  /** Phone: actions live in the foot bar — keep status only. */
  statusOnly?: boolean;
}): any {
  const React = getReact();
  const {
    syncedAt,
    syncedName,
    gridStale,
    refreshing,
    refreshKind,
    hasSnapshot,
    commandPending,
    canSort,
    sortRunning,
    onSort,
    shrineCandidates,
    inBank,
    statusOnly,
  } = props;
  const [now, setNow] = React.useState(() => Date.now());
  const [shrineOpen, setShrineOpen] = React.useState(false);
  const shrineWrapRef = React.useRef(null as HTMLDivElement | null);

  React.useEffect(() => {
    if ((shrineCandidates.total === 0 || inBank) && shrineOpen) {
      setShrineOpen(false);
    }
  }, [shrineCandidates.total, inBank, shrineOpen]);

  React.useEffect(() => {
    if (!shrineOpen) return;
    const onDocDown = (ev: MouseEvent) => {
      const wrap = shrineWrapRef.current;
      if (wrap && ev.target instanceof Node && wrap.contains(ev.target)) return;
      setShrineOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setShrineOpen(false);
    };
    document.addEventListener("mousedown", onDocDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDocDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [shrineOpen]);

  React.useEffect(() => {
    if (refreshing) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [refreshing]);

  let label = "No snapshot yet";
  let title =
    "Observer inventory arrives on observe welcome; none is loaded yet.";
  if (refreshing) {
    label = "Refreshing…";
    title =
      "Reconnecting observer for a fresh inventory snapshot from the server.";
  } else if (gridStale) {
    label = "Character changed";
    title =
      "Observed character changed; bag grid may still show the previous inventory until it redraws. Use Refresh if it stays stale.";
  } else if (syncedAt != null) {
    label = formatBagSyncedLabel(syncedAt, now);
    const who = syncedName ? ` for ${syncedName}` : "";
    title = `Observe welcome snapshot${who} (${new Date(syncedAt).toLocaleTimeString()}). Opening Bag does not refresh stock. Refresh reconnects the observer.`;
  } else if (hasSnapshot) {
    label = "Synced (age unknown)";
    title =
      "Inventory snapshot is loaded, but welcome time was not recorded (CommUI loaded after connect). Refresh for a fresh timestamp.";
  }
  if (!refreshing && !gridStale && refreshKind === "local") {
    title =
      "Last Refresh re-drew the local observing snapshot (no server round-trip).";
  } else if (!refreshing && !gridStale && refreshKind === "server") {
    title =
      "Last Refresh reconnected the observer and loaded a fresh welcome snapshot.";
  }

  const busy = refreshing || commandPending || sortRunning;
  const shrineLabel =
    shrineCandidates.compounds.length > 0 &&
    shrineCandidates.upgrades.length > 0
      ? `Up/Cmp (${shrineCandidates.total})`
      : shrineCandidates.compounds.length > 0
        ? `Compound (${shrineCandidates.compounds.length})`
        : `Upgrade (${shrineCandidates.upgrades.length})`;

  const renderShrineRow = (
    key: string,
    item: { name: string; level?: number; p?: string | null },
    count: number,
    showCount: boolean,
    onPick: () => void,
  ) =>
    e(
      "button",
      {
        key,
        type: "button",
        onClick: (ev: any) => {
          ev.preventDefault();
          ev.stopPropagation();
          setShrineOpen(false);
          onPick();
        },
        style: {
          display: "flex",
          alignItems: "center",
          gap: "10px",
          width: "100%",
          textAlign: "left",
          padding: "5px 8px",
          background: "#191b20",
          border: "1px solid #2b2e36",
          borderRadius: "3px",
          color: "#f2f3f5",
          cursor: "pointer",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          fontSize: "12px",
          fontWeight: 500,
          lineHeight: "1.25",
        },
        onMouseEnter: (ev: any) => {
          ev.currentTarget.style.background = "#242833";
          ev.currentTarget.style.borderColor = "#586074";
        },
        onMouseLeave: (ev: any) => {
          ev.currentTarget.style.background = "#191b20";
          ev.currentTarget.style.borderColor = "#2b2e36";
        },
      },
      e(
        "span",
        {
          style: {
            display: "inline-flex",
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
          },
        },
        e(ItemInstance, {
          name: item.name,
          size: 32,
          level: item.level,
          p: item.p != null ? String(item.p) : undefined,
          actual: {
            name: item.name,
            level: item.level,
            p: item.p,
          },
        }),
      ),
      e(
        "span",
        {
          style: {
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          },
        },
        itemInstanceLabel(item.name, { level: item.level, p: item.p }),
      ),
      showCount
        ? e(
            "span",
            {
              style: {
                flexShrink: 0,
                background: "#262114",
                border: "1px solid #5c4e26",
                borderRadius: "3px",
                padding: "1px 6px",
                color: "#f0d680",
                fontSize: "11px",
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              },
            },
            `×${count}`,
          )
        : null,
    );

  return e(
    "div",
    {
      className: "comm-bag-sync-chrome",
      style: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        height: `${BAG_SYNC_CHROME_HEIGHT}px`,
        boxSizing: "border-box",
        padding: "2px 4px",
        marginBottom: "2px",
        background: "rgba(12,12,12,0.92)",
        border: "1px solid #444",
        // Stretch with the inventory host — do not lock to BAG_FRAME_WIDTH
        // (fixed width + #bottomleftcorner borders wraps floats into 6+1 rows).
        // Phone sheets are ~390px; a 385 min-width overflows the sheet.
        width: "100%",
        minWidth: statusOnly ? 0 : BAG_FRAME_WIDTH,
      },
    },
    e(
      "span",
      {
        title,
        style: {
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontSize: TYPE.secondary,
          color: refreshing || gridStale || commandPending ? "#c9a227" : "#aaa",
          ...PIXEL_TEXT,
        },
      },
      label,
    ),
    !statusOnly && shrineCandidates.total > 0
      ? e(
          "div",
          {
            ref: shrineWrapRef,
            style: { flexShrink: 0 },
          },
          e(
            "button",
            {
              type: "button",
              disabled: busy || inBank,
              // a theme may draw these four as icons: what each is, and the count for a badge
              "data-ecu-bag-action": "upgrade",
              "data-count": inBank ? undefined : String(shrineCandidates.total),
              title: inBank
                ? "Cannot upgrade or compound inside the bank — leave the bank first."
                : "Available upgrades and compounds in your bag — click an item to open the shrine dialog.",
              onClick: (ev: any) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (inBank) return;
                setShrineOpen((prev: boolean) => !prev);
              },
              style: {
                flexShrink: 0,
                cursor: inBank ? "not-allowed" : busy ? "wait" : "pointer",
                fontSize: TYPE.secondary,
                lineHeight: "1.2",
                padding: "3px 8px",
                minHeight: "26px",
                margin: 0,
                border: inBank
                  ? "1px solid #444"
                  : shrineOpen
                    ? "1px solid #c9a227"
                    : "1px solid #7a6830",
                background:
                  busy || inBank
                    ? "#1a1a1a"
                    : shrineOpen
                      ? "#2a2414"
                      : "#221e14",
                color: busy || inBank ? "#777" : "#e8cf7a",
                ...PIXEL_TEXT,
              },
            },
            inBank ? "Up/Cmp (bank)" : shrineLabel,
          ),
          shrineOpen
            ? e(
                "div",
                {
                  className: "comm-bag-shrine-popover",
                  style: {
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    left: 0,
                    right: 0,
                    zIndex: 9999,
                    maxHeight: "360px",
                    overflowY: "auto",
                    background: "#121318",
                    border: "1px solid #5a5d66",
                    borderRadius: "4px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.88)",
                    padding: "6px",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  },
                },
                shrineCandidates.compounds.length > 0
                  ? e(
                      "div",
                      {
                        style: {
                          fontFamily:
                            "system-ui, -apple-system, 'Segoe UI', sans-serif",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#8cb4e8",
                          padding: "2px 4px",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        },
                      },
                      `Compound · ${shrineCandidates.compounds.length}`,
                    )
                  : null,
                ...shrineCandidates.compounds.map((c) =>
                  renderShrineRow(
                    "cmp:" + c.key,
                    c.offer.item,
                    c.count,
                    true,
                    () => openCompoundDialogForOffer(c.offer),
                  ),
                ),
                shrineCandidates.upgrades.length > 0
                  ? e(
                      "div",
                      {
                        style: {
                          fontFamily:
                            "system-ui, -apple-system, 'Segoe UI', sans-serif",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#e8cf7a",
                          padding: "6px 4px 2px",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          borderTop:
                            shrineCandidates.compounds.length > 0
                              ? "1px solid #2b2e36"
                              : "none",
                          marginTop:
                            shrineCandidates.compounds.length > 0 ? "2px" : 0,
                        },
                      },
                      `Upgrade · ${shrineCandidates.upgrades.length}`,
                    )
                  : null,
                ...shrineCandidates.upgrades.map((u) =>
                  renderShrineRow(
                    "upg:" + u.key,
                    u.offer.item,
                    u.count,
                    u.count > 1,
                    () => openUpgradeDialogForOffer(u.offer),
                  ),
                ),
              )
            : null,
        )
      : null,
    statusOnly
      ? null
      : canSort
        ? e(
            "button",
            {
              type: "button",
              "data-ecu-bag-action": "craft",
              title: "Open Crafting Workbench (filter by Bag / Bank mats + Queue)",
              onClick: (ev: any) => {
                ev.preventDefault();
                ev.stopPropagation();
                showCraftWorkbenchDialog();
              },
              style: {
                flexShrink: 0,
                cursor: "pointer",
                fontSize: TYPE.secondary,
                lineHeight: "1.2",
                padding: "3px 8px",
                minHeight: "26px",
                margin: 0,
                border: "1px solid #48647a",
                background: "#162028",
                color: "#a8d4f0",
                ...PIXEL_TEXT,
              },
            },
            "Craft",
          )
        : null,
    statusOnly
      ? null
      : canSort
        ? e(
            "button",
            {
              type: "button",
              disabled: busy,
              "data-ecu-bag-action": "sort",
              title:
                "Sort inventory on the watched character (configure rules in Settings → Bag). Uses swap()/imove — may take several moves.",
              onClick: (ev: any) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (onSort) onSort();
              },
              style: {
                flexShrink: 0,
                cursor: busy ? "wait" : "pointer",
                fontSize: TYPE.secondary,
                lineHeight: "1.2",
                padding: "3px 8px",
                minHeight: "26px",
                margin: 0,
                border: "1px solid #666",
                background: busy ? "#1a1a1a" : "#222",
                color: busy ? "#777" : "#ddd",
                ...PIXEL_TEXT,
              },
            },
            sortRunning ? "Sorting…" : "Sort",
          )
        : null,
    statusOnly
      ? null
      : e(
          "button",
          {
            type: "button",
            disabled: refreshing,
            "data-ecu-bag-action": "refresh",
            title:
              "Reconnect observer for a fresh inventory snapshot. Stock /comm has no lighter inventory refresh — falls back to re-drawing the local snapshot if reconnect is unavailable.",
            onClick: (ev: any) => {
              ev.preventDefault();
              ev.stopPropagation();
              refreshObservedInventory();
            },
            style: {
              flexShrink: 0,
              cursor: refreshing ? "wait" : "pointer",
              fontSize: TYPE.secondary,
              lineHeight: "1.2",
              padding: "3px 8px",
              minHeight: "26px",
              margin: 0,
              border: "1px solid #666",
              background: refreshing ? "#1a1a1a" : "#222",
              color: refreshing ? "#777" : "#ddd",
              ...PIXEL_TEXT,
            },
          },
          "Refresh",
        ),
  );
}

/**
 * Layout host for the game inventory (#bottomleftcorner).
 * Content is filled by the patched render_inventory; this panel only
 * owns placement via PositionedPanel and reparents the DOM host.
 *
 * Dummy is a sibling of the mount so React never clears #bottomleftcorner.
 */
export function BagPanel(props: BagPanelProps): any {
  const React = getReact();
  ensureBagPanelCss();
  const mountRef = React.useRef(null as HTMLDivElement | null);
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const headRef = React.useRef(null as HTMLDivElement | null);
  const phoneUi =
    typeof props.phoneUi === "boolean"
      ? props.phoneUi
      : resolveCommPhoneUi();
  const [expanded, setExpanded] = React.useState(() => phoneUi);
  React.useEffect(() => {
    if (!phoneUi) setExpanded(false);
    else setExpanded(true);
  }, [phoneUi]);
  const [open, setOpen] = React.useState(() => isInventoryOpen());
  const [phoneShrineOpen, setPhoneShrineOpen] = React.useState(false);
  const [syncedAt, setSyncedAt] = React.useState(() => getBagSyncedAt());
  const [syncedName, setSyncedName] = React.useState(() => getBagSyncedName());
  const [gridStale, setGridStale] = React.useState(() => isBagGridStale());
  const [refreshing, setRefreshing] = React.useState(() => isBagRefreshing());
  const [refreshKind, setRefreshKind] = React.useState(() =>
    getBagRefreshKind(),
  );
  const [hasSnapshot, setHasSnapshot] = React.useState(() =>
    hasObservingInventorySnapshot(),
  );
  const layoutEdit = !!props.layoutEdit;
  const showDummy = layoutEdit && !open && !refreshing;
  const showChrome = open || refreshing;
  const [commandPending, setCommandPending] = React.useState(() =>
    isObserverCommandPending(),
  );
  const [sortRunning, setSortRunning] = React.useState(() =>
    isBagSortRunning(),
  );
  const [sortProg, setSortProg] = React.useState(
    null as { pct: number; swaps: number } | null,
  );
  React.useEffect(() => {
    if (!sortRunning) {
      setSortProg(null);
      return;
    }
    const tick = () => setSortProg(getBagSortProgress());
    tick();
    const id = window.setInterval(tick, 150);
    return () => window.clearInterval(id);
  }, [sortRunning]);

  usePhoneShellExpand({
    panelId: "bag",
    shellClass: "ecu-bag-shell-expanded",
    rootRef,
    headRef,
    expanded,
    setExpanded,
    onFrameSizeRestore: props.onFrameSizeRestore,
    onRequestClose: props.onRequestClose,
  });

  React.useEffect(() => {
    attachInventoryToMount(mountRef.current);
    const unsubInv = subscribeInventory((next) => setOpen(next));
    const unsubSync = subscribeBagSync(() => {
      setSyncedAt(getBagSyncedAt());
      setSyncedName(getBagSyncedName());
      setGridStale(isBagGridStale());
      setRefreshing(isBagRefreshing());
      setRefreshKind(getBagRefreshKind());
      setHasSnapshot(hasObservingInventorySnapshot());
    });
    const unsubPending = subscribeObserverCommandPending(() => {
      setCommandPending(isObserverCommandPending());
      setSortRunning(isBagSortRunning());
    });
    const host = ensureInventoryHost();
    const unsubMenu = installBagItemContextMenu(host);
    const unsubTip = installBagItemCooltip(host);
    const unsubDrag = installBagDragDrop(host);
    return () => {
      unsubInv();
      unsubSync();
      unsubPending();
      unsubMenu();
      unsubTip();
      unsubDrag();
      // Keep #bottomleftcorner alive across panel unmount (Bag close).
      const h = document.getElementById(HOST_ID);
      if (h) document.body.appendChild(h);
    };
  }, []);

  const canSort = canEditObservedBag();
  const observing = !!getObservingId();

  React.useEffect(() => {
    if (!sortRunning) return;
    const id = window.setInterval(() => {
      if (!isBagSortRunning()) setSortRunning(false);
    }, 400);
    return () => window.clearInterval(id);
  }, [sortRunning]);

  React.useLayoutEffect(() => {
    attachInventoryToMount(mountRef.current);
    if (open) refreshInventoryItemTitles();
  }, [open, refreshing, showDummy, props.tradeRevision]);

  /**
   * Phone sheet: fit #bottomleftcorner into the mount width.
   * Fixed zoom:1.45 (~558px) clipped the 7-col grid on ~390px phones.
   */
  React.useLayoutEffect(() => {
    if (!phoneUi || !expanded) return;
    const mount = mountRef.current;
    if (!mount) return;

    const fitZoom = () => {
      const host = mount.querySelector(
        "#" + HOST_ID,
      ) as HTMLElement | null;
      if (!host) return;
      const prevZoom = host.style.zoom;
      host.style.zoom = "1";
      // Prefer live board width (7 nowrap cols); fall back to measured frame.
      const natural = Math.max(
        host.scrollWidth || 0,
        host.offsetWidth || 0,
        BAG_FRAME_WIDTH,
      );
      host.style.zoom = prevZoom;
      const avail = Math.max(0, mount.clientWidth);
      if (avail <= 0 || natural <= 0) return;
      // Fill width; soft-cap so large sheets don't balloon slot hit targets.
      const z = Math.min(1.25, Math.max(0.72, avail / natural));
      mount.style.setProperty(
        "--ecu-bag-phone-zoom",
        String(Number(z.toFixed(4))),
      );
    };

    fitZoom();
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => fitZoom())
        : null;
    if (ro) ro.observe(mount);
    const mo = new MutationObserver(() => fitZoom());
    const host = mount.querySelector("#" + HOST_ID);
    if (host) mo.observe(host, { childList: true, subtree: true });
    return () => {
      if (ro) ro.disconnect();
      mo.disconnect();
    };
  }, [phoneUi, expanded, open, refreshing, showDummy]);

  const showNeedObserve = phoneUi && !observing && !showDummy && !refreshing;

  const inBank = isBankMap(getObserving()?.map);
  const shrineCandidates = canSort
    ? listReadyBagShrineCandidates(observingBagItems(), getG())
    : { compounds: [], upgrades: [], total: 0 };
  const phoneShrineLabel =
    shrineCandidates.compounds.length > 0 &&
    shrineCandidates.upgrades.length > 0
      ? `Up/Cmp (${shrineCandidates.total})`
      : shrineCandidates.compounds.length > 0
        ? `Compound (${shrineCandidates.compounds.length})`
        : `Upgrade (${shrineCandidates.upgrades.length})`;

  const renderPhoneShrineRow = (
    key: string,
    item: { name: string; level?: number; p?: string | null },
    count: number,
    showCount: boolean,
    onPick: () => void,
  ) =>
    e(
      "button",
      {
        key,
        type: "button",
        onClick: (ev: any) => {
          ev.preventDefault();
          ev.stopPropagation();
          setPhoneShrineOpen(false);
          onPick();
        },
        style: {
          display: "flex",
          alignItems: "center",
          gap: "12px",
          width: "100%",
          minHeight: "48px",
          textAlign: "left",
          padding: "8px 10px",
          background: "#191b20",
          border: "1px solid #2b2e36",
          borderRadius: "6px",
          color: "#f2f3f5",
          cursor: "pointer",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          fontSize: "14px",
          fontWeight: 500,
          lineHeight: "1.25",
        },
      },
      e(
        "span",
        {
          style: {
            display: "inline-flex",
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
          },
        },
        e(ItemInstance, {
          name: item.name,
          size: 36,
          level: item.level,
          p: item.p != null ? String(item.p) : undefined,
          actual: {
            name: item.name,
            level: item.level,
            p: item.p,
          },
        }),
      ),
      e(
        "span",
        {
          style: {
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          },
        },
        itemInstanceLabel(item.name, { level: item.level, p: item.p }),
      ),
      showCount
        ? e(
            "span",
            {
              style: {
                flexShrink: 0,
                background: "#262114",
                border: "1px solid #5c4e26",
                borderRadius: "4px",
                padding: "2px 8px",
                color: "#f0d680",
                fontSize: "12px",
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              },
            },
            `×${count}`,
          )
        : null,
    );

  return e(
    "div",
    {
      ref: rootRef,
      className:
        "comm-bag-panel" +
        (phoneUi ? " is-phone" : "") +
        (expanded ? " is-expanded" : ""),
      "data-ecu-panel": "bag",
      "data-ecu-tour": "bag-panel",
      style: {
        // Dummy silhouette is click-through in layout edit (header drags).
        pointerEvents: showDummy ? "none" : "auto",
        // Open bag: minWidth only — explicit width shrinks #bottomleftcorner
        // under its gray border/padding and breaks the 7-col float grid.
        width: showDummy || expanded ? (showDummy ? BAG_FRAME_WIDTH : undefined) : undefined,
        minWidth: expanded
          ? 0
          : showDummy
            ? BAG_FRAME_WIDTH
            : showChrome
              ? BAG_FRAME_WIDTH
              : "120px",
        minHeight: showDummy
          ? BAG_FRAME_HEIGHT
          : showChrome
            ? undefined
            : "8px",
        height: showDummy ? BAG_FRAME_HEIGHT : undefined,
        boxSizing: "border-box",
      },
    },
    e(
      "div",
      { className: "comm-bag-panel__head", ref: headRef },
      e("span", { className: "comm-bag-panel__title" }, "Bag"),
      e("span", { className: "comm-bag-panel__headGrow" }),
      e(PanelExpandButton, {
        expanded,
        onToggle: () => setExpanded(!expanded),
        expandTitle: "Expand bag",
        restoreTitle: "Restore bag size",
        className: "comm-bag-panel__expand",
      }),
    ),
    showNeedObserve
      ? e(
          "div",
          { className: "comm-bag-panel__empty" },
          e(
            "div",
            { className: "comm-bag-panel__empty-icon", "aria-hidden": true },
            "B",
          ),
          e(
            "div",
            { className: "comm-bag-panel__empty-title" },
            "Bag needs a character",
          ),
          e(
            "div",
            { className: "comm-bag-panel__empty-copy" },
            "Watch someone first so inventory sync has a source. Your bag stays closed until then.",
          ),
          e(
            "ol",
            { className: "comm-bag-panel__empty-steps" },
            e("li", null, "Tap Watch a character below."),
            e("li", null, "Choose someone in your party or nearby."),
            e("li", null, "Bag opens when you are watching them."),
          ),
          e(
            "button",
            {
              type: "button",
              className: "comm-bag-panel__empty-btn",
              onClick: () => {
                if (props.onRequestClose) props.onRequestClose();
                openPhoneObserve();
              },
            },
            "Watch a character",
          ),
        )
      : null,
    !showNeedObserve && showChrome
      ? e(BagSyncChrome, {
          syncedAt,
          syncedName,
          gridStale,
          refreshing,
          refreshKind,
          hasSnapshot,
          commandPending,
          canSort,
          sortRunning,
          shrineCandidates,
          inBank,
          statusOnly: phoneUi,
          onSort: () => {
            if (bagSortCommand()) setSortRunning(true);
          },
        })
      : null,
    !showNeedObserve && sortProg
      ? e(
          "div",
          {
            className: "comm-bag-sort-progress",
            style: {
              padding: "3px 6px 5px",
              marginBottom: "2px",
              background: "rgba(12,12,12,0.92)",
              border: "1px solid #444",
              display: "flex",
              flexDirection: "column",
              gap: "3px",
            },
          },
          e(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                fontSize: "10px",
                color: "#e8cf7a",
                fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
                fontVariantNumeric: "tabular-nums",
              },
            },
            e("span", null, `Sorting bag (${sortProg.swaps} swaps)…`),
            e("span", null, `${sortProg.pct}%`),
          ),
          e(
            "div",
            {
              style: {
                width: "100%",
                height: "5px",
                borderRadius: "3px",
                background: "rgba(255,255,255,0.1)",
                overflow: "hidden",
              },
            },
            e("div", {
              style: {
                height: "100%",
                width: `${sortProg.pct}%`,
                background: "linear-gradient(90deg, #c9a227 0%, #f0d680 100%)",
                transition: "width 150ms linear",
              },
            }),
          ),
        )
      : null,
    showDummy ? e(BagDummy) : null,
    e("div", {
      ref: mountRef,
      className: "comm-bag-mount",
      id: "comm-bag-mount",
      style: {
        // Keep mount in DOM for reparenting; hide while silhouette / CTA shows.
        display: showDummy || showNeedObserve ? "none" : undefined,
        pointerEvents: "auto",
      },
    }),
    phoneUi && !showNeedObserve
      ? e(
          "div",
          { className: "comm-bag-panel__phoneFoot" },
          e(
            "div",
            { className: "comm-bag-panel__phoneActs" },
            shrineCandidates.total > 0
              ? e(
                  "button",
                  {
                    type: "button",
                    className: "comm-bag-panel__phoneAct",
                    disabled:
                      refreshing || commandPending || sortRunning || inBank,
                    title: inBank
                      ? "Cannot upgrade or compound inside the bank — leave the bank first."
                      : undefined,
                    style: inBank
                      ? {
                          borderColor: "#444",
                          background: "#1a1a1a",
                          color: "#777",
                        }
                      : {
                          borderColor: "#7a6830",
                          background: "#221e14",
                          color: "#e8cf7a",
                        },
                    onClick: () => {
                      if (!inBank) setPhoneShrineOpen(true);
                    },
                  },
                  inBank ? "Up/Cmp (bank)" : phoneShrineLabel,
                )
              : null,
            canSort
              ? e(
                  "button",
                  {
                    type: "button",
                    className: "comm-bag-panel__phoneAct",
                    style: {
                      borderColor: "#48647a",
                      background: "#162028",
                      color: "#a8d4f0",
                    },
                    onClick: () => showCraftWorkbenchDialog(),
                  },
                  "Craft",
                )
              : null,
            canSort
              ? e(
                  "button",
                  {
                    type: "button",
                    className: "comm-bag-panel__phoneAct",
                    disabled: refreshing || commandPending || sortRunning,
                    onClick: () => {
                      if (bagSortCommand()) setSortRunning(true);
                    },
                  },
                  sortRunning ? "Sorting…" : "Sort",
                )
              : null,
            e(
              "button",
              {
                type: "button",
                className: "comm-bag-panel__phoneAct",
                disabled: refreshing,
                onClick: () => refreshObservedInventory(),
              },
              refreshing ? "Refreshing…" : "Refresh",
            ),
          ),
          props.onRequestClose
            ? e(
                "button",
                {
                  type: "button",
                  className: "comm-bag-panel__phoneDone",
                  onClick: () =>
                    props.onRequestClose && props.onRequestClose(),
                },
                "Done",
              )
            : null,
        )
      : null,
    phoneUi && phoneShrineOpen && !inBank && shrineCandidates.total > 0
      ? e(
          "div",
          {
            className: "comm-bag-shrine-sheet-backdrop",
            style: {
              position: "fixed",
              inset: 0,
              zIndex: 2147483003,
              background: "rgba(0,0,0,0.72)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              pointerEvents: "auto",
            },
            onClick: (ev: any) => {
              if (ev.target === ev.currentTarget) setPhoneShrineOpen(false);
            },
          },
          e(
            "div",
            {
              className: "comm-bag-shrine-sheet",
              style: {
                width: "100%",
                maxHeight: "78dvh",
                overflowY: "auto",
                background: "#121318",
                borderTop: "2px solid #5a5d66",
                borderRadius: "12px 12px 0 0",
                padding:
                  "12px 12px calc(14px + env(safe-area-inset-bottom, 0px))",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              },
            },
            e(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 2px 4px",
                  borderBottom: "1px solid #2b2e36",
                },
              },
              e(
                "span",
                {
                  style: {
                    fontFamily:
                      "system-ui, -apple-system, 'Segoe UI', sans-serif",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#f2f3f5",
                  },
                },
                "Upgrade / Compound",
              ),
              e(
                "button",
                {
                  type: "button",
                  onClick: () => setPhoneShrineOpen(false),
                  style: {
                    minHeight: "34px",
                    padding: "4px 12px",
                    background: "#22252e",
                    border: "1px solid #4a4f5e",
                    borderRadius: "5px",
                    color: "#e6e8ee",
                    fontSize: "12px",
                    fontWeight: 500,
                    cursor: "pointer",
                  },
                },
                "Close",
              ),
            ),
            shrineCandidates.compounds.length > 0
              ? e(
                  "div",
                  {
                    style: {
                      fontFamily:
                        "system-ui, -apple-system, 'Segoe UI', sans-serif",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#8cb4e8",
                      padding: "4px 2px 2px",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    },
                  },
                  `Compound · ${shrineCandidates.compounds.length}`,
                )
              : null,
            ...shrineCandidates.compounds.map((c) =>
              renderPhoneShrineRow(
                "pcmp:" + c.key,
                c.offer.item,
                c.count,
                true,
                () => openCompoundDialogForOffer(c.offer),
              ),
            ),
            shrineCandidates.upgrades.length > 0
              ? e(
                  "div",
                  {
                    style: {
                      fontFamily:
                        "system-ui, -apple-system, 'Segoe UI', sans-serif",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#e8cf7a",
                      padding: "8px 2px 2px",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      borderTop:
                        shrineCandidates.compounds.length > 0
                          ? "1px solid #2b2e36"
                          : "none",
                      marginTop:
                        shrineCandidates.compounds.length > 0 ? "4px" : 0,
                    },
                  },
                  `Upgrade · ${shrineCandidates.upgrades.length}`,
                )
              : null,
            ...shrineCandidates.upgrades.map((u) =>
              renderPhoneShrineRow(
                "pupg:" + u.key,
                u.offer.item,
                u.count,
                u.count > 1,
                () => openUpgradeDialogForOffer(u.offer),
              ),
            ),
          ),
        )
      : null,
  );
}
