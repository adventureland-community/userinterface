/**
 * Market hub — visual/interaction port of agentic/mockups/multimerchant-market.html.
 * Layout: You (bag+stand) | Market grid | Focus (gives strip + sells/wants).
 */

import { getReact, e } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { canEditObservedGear } from "../../host/gearObserved";
import { scalePollMs } from "../../lib/perfPrefs";
import {
  buildMerchantDirectory,
  flattenListings,
  pullMerchants,
  cancelMarketTravel,
  subscribeMarketTravel,
  hydrateMarketCacheFromIdb,
  schedulePersistMarketCache,
  getCachedMarketMerchants,
  type MarketTravelItinerary,
} from "../../host/market";
import {
  reconcileCatalogPull,
  reconcileLiveOpenStands,
  liveOpenStandSignature,
  marketCacheContentEqual,
  type CachedMarketMerchant,
} from "../../lib/market/marketPersistLogic";
import {
  actOnMarketListing,
  canActOnListing,
  delistOwnMarketListing,
  giveawayBagStackOnTrade,
  listBagStackOnTrade,
  offerBagStackOnTrade,
  mirrorOrUndercutListing,
  repriceOwnMarketListing,
  travelToListing,
} from "../../host/market/marketListingActions";
import {
  showMarketOfferMenu,
  showGiveawayParticipants,
  type MarketOfferMenuAction,
} from "./marketOfferMenu";
import {
  filterMarketListings,
  groupMarketListings,
  groupTradeOffersByMerchant,
  marketGroupHasArb,
  marketGroupHasBothPrices,
  sortMarketGroups,
  sortMarketListings,
  MARKET_GROUP_SORT_OPTIONS,
  type MarketGroupSort,
  type MarketItemGroup,
} from "../../lib/market/marketBrowse";
import { getSettings, patchSettings } from "../../lib/settings";
import {
  buildMarketSearchSuggestions,
  rewriteIsInFilter,
  syncTogglesFromQuery,
  type MarketToggleSync,
} from "../../lib/market/marketQuery";
import {
  collapseMarketBagStacks,
  marketBagStackKey,
  type MarketBagStack,
} from "../../lib/market/marketBagStacks";
import { collapseMarketStandPackSlots } from "../../lib/market/marketStandPackStacks";
import type { MarketListingRow } from "../../lib/market/marketTypes";
import { formatGiveawayTimeLeft, formatTradeGold, formatTradeWantLabel, formatTradeOfferRatio } from "../../lib/tradeHelpers";
import { formatRelativeAge } from "../../lib/format";
import { resolveOwnTradeEntity } from "../../lib/tradeEntityResolve";
import { itemInstanceLabel } from "../../lib/gameIcon";
import { simpleDistance } from "../../host/al";
import {
  ensureBankSnapshot,
  getCachedBankSnapshot,
  hydrateBankCacheFromIdb,
  subscribeBankSnapshot,
} from "../../host/bank";
import { bankStoreCommand } from "../../host/bank/bankCommands";
import type { ItemFingerprint } from "../../host/mail/types";
import {
  bankQtyFor,
  buildBankQtyIndex,
} from "../../lib/bank/bankStock";
import type { BankSnapshot } from "../../lib/bank/bankTypes";
import { ItemInstance } from "../chrome/ItemInstance";
import { QuerySearchField } from "../chrome/QuerySearchField";
import { showTradeWishlistPicker } from "../gear/tradeWishlistPicker";
import {
  merchantCloseCommand,
  merchantOpenCommand,
} from "../../host/tradeCommands";
import {
  merchantStandCapacity,
  merchantStandSlotNames,
  observingTradeSlotNames,
  personalTradeSlotNames,
  tradeSlotIsEmpty,
} from "../../lib/tradeSlots";
import {
  hasObservingInventorySnapshot,
  refreshObservedInventory,
} from "../../host/inventory";
import { mergeStandTradeSlotsForUi } from "../../lib/standTradeSlotMemory";
import { TradeSlotCell } from "../trade/TradeSlotCell";
import { openTradeItemInfo } from "../trade/tradeSlotActions";
import { ensureMarketPanelCss } from "./marketPanelCss";
import { PanelExpandButton } from "../chrome/panelExpandControl";
import { installPeerPageGestures } from "../chrome/peerPageGestures";
import { usePhoneShellExpand } from "../chrome/usePhoneShellExpand";
import { resolveCommPhoneUi } from "../../lib/viewport";
import { stepPeerPage } from "../../lib/peerPages";

export type MarketPanelProps = {
  entities: EntityLike[];
  observing?: EntityLike | null;
  layoutEdit?: boolean;
  seedMerchant?: string | null;
  seedDesk?: "buy" | "sell" | null;
  seedSeq?: number;
  /** Restore saved frame size after leaving FULL mode. */
  onFrameSizeRestore?: (size: { w: number; h: number }) => void;
  /** Phone swipe-down / close control. */
  onRequestClose?: () => void;
  /** CommUI resolved profile — prefer over raw window size. */
  phoneUi?: boolean;
};

const CATALOG_REFRESH_MS = 45000;

type Facet = "all" | "sale" | "wanted" | "giveaway" | "trade";

const MARKET_FACET_PAGES: Array<{ key: Facet; label: string }> = [
  { key: "all", label: "All" },
  { key: "sale", label: "Selling" },
  { key: "wanted", label: "Buying" },
  { key: "giveaway", label: "Giveaways" },
  { key: "trade", label: "Trades" },
];
/** Phone foot facets — keep to 3 thumbs; Gifts/Trades stay in Filters. */
const MARKET_FACET_PAGES_PHONE: Array<{ key: Facet; label: string }> = [
  { key: "all", label: "All" },
  { key: "sale", label: "Buy" },
  { key: "wanted", label: "Sell" },
];
const MARKET_FACET_KEYS = MARKET_FACET_PAGES.map((p) => p.key);

function bagNameSet(observing: EntityLike | null | undefined): Record<string, boolean> {
  const out: Record<string, boolean> = Object.create(null);
  const items = observing && observing.items;
  if (!items) return out;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it && it.name) out[String(it.name).toLowerCase()] = true;
  }
  return out;
}

function friendNameSet(
  entities: EntityLike[],
  observing: EntityLike | null | undefined,
): Record<string, boolean> {
  const out: Record<string, boolean> = Object.create(null);
  const party = observing && observing.party ? String(observing.party) : "";
  if (!party) return out;
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    if (!ent || !ent.name || !ent.party) continue;
    if (String(ent.party) !== party) continue;
    if (observing && ent.id === observing.id) continue;
    out[String(ent.name).toLowerCase()] = true;
  }
  return out;
}

/** Prefer live window.observing (bag items) over tick snapshot. */
function useLiveObserving(
  fallback: EntityLike | null | undefined,
): EntityLike | null | undefined {
  const React = getReact();
  const read = () => {
    const w = typeof window !== "undefined" ? window.observing : null;
    return (w || fallback || null) as EntityLike | null;
  };
  const fp = (obs: EntityLike | null) => {
    if (!obs) return "";
    const items = Array.isArray(obs.items) ? obs.items : null;
    let filled = 0;
    let gold = obs.gold != null ? String(obs.gold) : "";
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i] && items[i].name) filled++;
      }
    }
    const stand = obs.stand != null && obs.stand !== false ? "1" : "0";
    const slots = obs.slots ? Object.keys(obs.slots).length : 0;
    return (
      String(obs.id || "") +
      "\0" +
      String(obs.name || "") +
      "\0" +
      gold +
      "\0" +
      filled +
      "\0" +
      stand +
      "\0" +
      slots +
      "\0" +
      (items ? "1" : "0")
    );
  };
  const [obs, setObs] = React.useState(read);
  React.useEffect(() => {
    const id = window.setInterval(() => {
      const next = read();
      setObs((prev: EntityLike | null) =>
        fp(prev) === fp(next) ? prev : next,
      );
    }, scalePollMs(500, "data"));
    return () => window.clearInterval(id);
  }, [fallback && fallback.id]);
  return obs;
}

function itemLabel(name: string, level?: number, p?: string | null): string {
  return (
    itemInstanceLabel(name, {
      level,
      p: p != null ? String(p) : undefined,
    }) || name
  );
}

function currentServerRaw(): string {
  const region =
    typeof window.server_region === "string" ? window.server_region : "";
  const ident =
    typeof window.server_identifier === "string"
      ? window.server_identifier
      : "";
  if (region && ident) return region + ident;
  return region || ident || "";
}

function formatMarketServer(server?: string | null): string {
  const rawIn = server || currentServerRaw();
  if (!rawIn) return "?";
  const fn = (
    window as Window & { server_to_ui?: (key: string) => string }
  ).server_to_ui;
  if (typeof fn === "function") {
    try {
      const label = fn(String(rawIn));
      if (label) return String(label);
    } catch {
      /* fall through */
    }
  }
  const raw = String(rawIn).replace(/^SR_/i, "");
  const m = raw.match(/^([A-Z]+?)(I[IVX]*|V|X)?$/i);
  if (m && m[2]) return m[1].toUpperCase() + " " + m[2].toUpperCase();
  return raw || "?";
}

type OfferLocationMeta = {
  server: string;
  map: string;
  distance: string;
  qty: string;
  cache: string;
  cacheTip?: string;
};

/** Discrete location / stock / cache bits for focus offer cards. */
function offerLocationMeta(
  row: MarketListingRow,
  observing: EntityLike | null | undefined,
  now = Date.now(),
): OfferLocationMeta {
  const server = formatMarketServer(row.server);
  const map = row.map ? String(row.map) : "";
  let distance = "";
  const sameMap =
    row.merchantStatus === "inRange" ||
    row.merchantStatus === "sameMap" ||
    row.merchantStatus === "you";
  if (
    sameMap &&
    row.x != null &&
    row.y != null &&
    observing &&
    (observing.real_x != null ||
      observing.x != null ||
      observing.real_y != null ||
      observing.y != null)
  ) {
    const d = Math.round(
      simpleDistance(
        { x: row.x, y: row.y },
        {
          x: observing.real_x ?? observing.x,
          y: observing.real_y ?? observing.y,
        },
      ),
    );
    if (Number.isFinite(d)) distance = d + " away";
  }
  const qty =
    row.giveaway
      ? (row.giveawayEntries != null ? row.giveawayEntries : 0) + " in"
      : row.q != null && row.q > 1
        ? "×" + String(row.q | 0)
        : "";

  let cache = "";
  let cacheTip: string | undefined;
  const closedStand =
    !row.standOpen && /^trade([5-9]|\d{2,})$/.test(row.slot);
  if (row.catalogOnly || closedStand) {
    const age = offerCacheAgeLabel(row, now);
    const kind = row.catalogOnly ? "cached" : "closed";
    cache = age ? kind + " · " + age : kind;
    cacheTip = row.catalogOnly
      ? age
        ? "Cached listing · last refreshed " + age
        : "Cached listing (age unknown)"
      : age
        ? "Stand closed · last seen " + age
        : "Stand closed";
  }

  return { server, map, distance, qty, cache, cacheTip };
}

function offerCacheAgeLabel(row: MarketListingRow, now = Date.now()): string {
  const at = row.lastRefreshedAt;
  if (at == null || !(at > 0)) return "";
  return formatRelativeAge(at, now);
}

function actionLabel(row: MarketListingRow): string {
  if (row.merchantStatus === "you") return "Yours";
  if (canActOnListing(row)) {
    if (row.giveaway) return "Join";
    if (row.tradeOffer) return "Swap";
    return row.buyOrder ? "Sell" : "Buy";
  }
  return "Travel";
}

function marketItemIcon(
  name: string,
  opts: {
    level?: number;
    p?: string | null;
    data?: string;
    size: number;
    q?: number;
    bankQ?: number;
    title?: string;
    forceShowQ?: boolean;
  },
): any {
  return e(ItemInstance, {
    name,
    size: opts.size,
    level: opts.level,
    q: opts.q,
    bankQ: opts.bankQ && opts.bankQ > 0 ? opts.bankQ : undefined,
    p: opts.p != null ? String(opts.p) : undefined,
    data: opts.data,
    actual: {
      name,
      level: opts.level,
      q: opts.q,
      p: opts.p,
      ...(opts.data ? { data: opts.data } : {}),
    },
    title: opts.title,
    forceShowQ: opts.forceShowQ,
  });
}

function nextBest(
  rows: MarketListingRow[],
  side: "buy" | "sell",
): MarketListingRow | null {
  const wantBuy = side === "buy";
  let best: MarketListingRow | null = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (wantBuy) {
      if (r.buyOrder || r.giveaway || r.tradeOffer) continue;
      if (!(r.price > 0)) continue;
      if (!canActOnListing(r)) continue;
      if (!best || r.price < best.price) best = r;
    } else {
      if (!r.buyOrder || r.giveaway || r.tradeOffer) continue;
      if (!(r.price > 0)) continue;
      if (!canActOnListing(r)) continue;
      if (!best || r.price > best.price) best = r;
    }
  }
  return best;
}

export function MarketPanel(props: MarketPanelProps): any {
  const React = getReact();
  ensureMarketPanelCss();
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const headRef = React.useRef(null as HTMLDivElement | null);
  const bodyRef = React.useRef(null as HTMLDivElement | null);
  const phoneUi =
    typeof props.phoneUi === "boolean"
      ? props.phoneUi
      : resolveCommPhoneUi();
  const [expanded, setExpanded] = React.useState(() => phoneUi);
  const [filtersOpen, setFiltersOpen] = React.useState(() => phoneUi);
  /** Phone: Bag/Stand sheet collapsed so the catalog keeps the viewport. */
  const [youOpen, setYouOpen] = React.useState(false);

  React.useEffect(() => {
    if (!phoneUi) setExpanded(false);
    else setExpanded(true);
  }, [phoneUi]);

  usePhoneShellExpand({
    panelId: "market",
    shellClass: "ecu-market-shell-expanded",
    rootRef,
    headRef,
    expanded,
    setExpanded,
    onFrameSizeRestore: props.onFrameSizeRestore,
    onRequestClose: props.onRequestClose,
  });

  const [query, setQuery] = React.useState("");
  const [facet, setFacet] = React.useState("all" as Facet);
  const [groupSort, setGroupSort] = React.useState("dual" as MarketGroupSort);
  const [nearOnly, setNearOnly] = React.useState(false);
  const [canAfford, setCanAfford] = React.useState(false);
  const [haveStock, setHaveStock] = React.useState(false);
  const [favOnly, setFavOnly] = React.useState(false);
  const [favoriteKeys, setFavoriteKeys] = React.useState(() =>
    getSettings().marketFavoriteKeys.slice(),
  );
  const [merchantFilter, setMerchantFilter] = React.useState(
    null as string | null,
  );
  const [focusKey, setFocusKey] = React.useState(null as string | null);
  const [bagStackKey, setBagStackKey] = React.useState(
    null as string | null,
  );
  const [standCompact, setStandCompact] = React.useState(true);
  const [clock, setClock] = React.useState(() => Date.now());
  const [catalogMerchants, setCatalogMerchants] = React.useState(
    [] as CachedMarketMerchant[],
  );
  const [catalogMsg, setCatalogMsg] = React.useState("");
  const [catalogLoading, setCatalogLoading] = React.useState(false);
  const [pulledAt, setPulledAt] = React.useState(null as string | null);
  const [travel, setTravel] = React.useState(
    null as MarketTravelItinerary | null,
  );
  const [bankSnap, setBankSnap] = React.useState(
    () => getCachedBankSnapshot() as BankSnapshot | null,
  );

  React.useEffect(() => subscribeMarketTravel(setTravel), []);

  React.useEffect(() => {
    return subscribeBankSnapshot((snap) => setBankSnap(snap));
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void hydrateBankCacheFromIdb().then((fromIdb) => {
      if (cancelled || !fromIdb) return;
      setBankSnap((prev: BankSnapshot | null) => prev || fromIdb);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void ensureBankSnapshot({ maxAgeMs: 60_000 }).then((res) => {
      if (cancelled || res.ok === false) return;
      setBankSnap(res.snapshot);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const bankQtyIndex = React.useMemo(
    () => buildBankQtyIndex(bankSnap),
    [bankSnap],
  );

  React.useEffect(() => {
    let cancelled = false;
    void hydrateMarketCacheFromIdb().then((merchants) => {
      if (cancelled || !merchants.length) return;
      setCatalogMerchants((prev) => (prev.length ? prev : merchants));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (props.seedSeq == null) return;
    let nextQ = "";
    let nextFacet: Facet = "all";
    if (props.seedMerchant) {
      setMerchantFilter(String(props.seedMerchant));
      nextQ = "merchant:" + String(props.seedMerchant);
    }
    if (props.seedDesk === "buy") nextFacet = "sale";
    if (props.seedDesk === "sell") nextFacet = "wanted";
    nextQ = rewriteIsInFilter(nextQ, {
      facet: nextFacet,
      nearOnly: false,
      canAfford: false,
      haveStock: false,
    });
    setQuery(nextQ);
    setFacet(nextFacet);
    setNearOnly(false);
    setCanAfford(false);
    setHaveStock(false);
  }, [props.seedSeq]);

  const refreshCatalog = React.useCallback(async () => {
    setCatalogLoading(true);
    setCatalogMsg("");
    const res = await pullMerchants();
    setCatalogLoading(false);
    if (!res.ok) {
      // Overlay preview has no hub /api/pull_merchants — keep seeded cache.
      if ((window as { __ecuOverlayPreview?: boolean }).__ecuOverlayPreview) {
        const seeded = getCachedMarketMerchants();
        if (seeded.length) {
          setCatalogMerchants(seeded);
          setCatalogMsg("");
          return;
        }
      }
      setCatalogMsg(res.message || "Catalog refresh failed");
      return;
    }
    const now = Date.now();
    setCatalogMerchants((prev) => {
      const next = reconcileCatalogPull(prev, res.chars, now);
      schedulePersistMarketCache(next);
      return next;
    });
    setPulledAt(res.pulledAt || new Date().toISOString());
  }, []);

  React.useEffect(() => {
    void refreshCatalog();
    const id = window.setInterval(() => {
      void refreshCatalog();
    }, CATALOG_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refreshCatalog]);

  React.useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const liveStandSig = liveOpenStandSignature(props.entities);
  const entitiesRef = React.useRef(props.entities);
  entitiesRef.current = props.entities;
  React.useEffect(() => {
    const now = Date.now();
    setCatalogMerchants((prev) => {
      const next = reconcileLiveOpenStands(prev, entitiesRef.current, now);
      if (marketCacheContentEqual(prev, next)) return prev;
      schedulePersistMarketCache(next);
      return next;
    });
  }, [liveStandSig]);

  const observing = useLiveObserving(props.observing);
  const ownEntity = resolveOwnTradeEntity(props.entities, observing);
  const friends = friendNameSet(props.entities, observing);
  const bagNames = bagNameSet(observing);
  const gold =
    observing && typeof observing.gold === "number" ? observing.gold : 0;
  const gearEditable = canEditObservedGear(ownEntity, false);
  const bagSynced = hasObservingInventorySnapshot();

  const merchants = buildMerchantDirectory({
    entities: props.entities,
    catalogMerchants,
    observing,
  });
  const flat = flattenListings(merchants);
  const applyQuery = (next: string) => {
    setQuery(next);
    const sync = syncTogglesFromQuery(next);
    setFacet(sync.facet);
    setNearOnly(sync.nearOnly);
    setCanAfford(sync.canAfford);
    setHaveStock(sync.haveStock);
    if (phoneUi && next.trim().length > 0) setFiltersOpen(true);
    if (merchantFilter && next.toLowerCase().indexOf("merchant:") < 0) {
      setMerchantFilter(null);
    }
  };
  const applyToggleSync = (next: MarketToggleSync) => {
    const rewritten = rewriteIsInFilter(query, next);
    setQuery(rewritten);
    setFacet(next.facet);
    setNearOnly(next.nearOnly);
    setCanAfford(next.canAfford);
    setHaveStock(next.haveStock);
  };
  const facetRef = React.useRef(facet);
  facetRef.current = facet;
  const nearRef = React.useRef(nearOnly);
  nearRef.current = nearOnly;
  const affordRef = React.useRef(canAfford);
  affordRef.current = canAfford;
  const haveRef = React.useRef(haveStock);
  haveRef.current = haveStock;
  const applyToggleSyncRef = React.useRef(applyToggleSync);
  applyToggleSyncRef.current = applyToggleSync;

  React.useEffect(() => {
    if (!phoneUi) return;
    const panelEl = rootRef.current;
    if (!panelEl) return;
    return installPeerPageGestures(panelEl, {
      onPageSwipe: (dir) => {
        const next = stepPeerPage(MARKET_FACET_KEYS, facetRef.current, dir);
        if (!next || next === facetRef.current) return;
        applyToggleSyncRef.current({
          facet: next as Facet,
          nearOnly: nearRef.current,
          canAfford: affordRef.current,
          haveStock: haveRef.current,
        });
      },
      allowStart: (target) => {
        if (!(target instanceof Element)) return false;
        if (target.closest("input, textarea, select, [contenteditable='true']")) {
          return false;
        }
        // Listing / bag tiles are buttons — still allow facet page swipes.
        if (target.closest(".MarketPanel-tools, .MarketPanel-head")) return false;
        if (target.closest(".MarketPanel-seg, .MarketPanel-togs, .MarketPanel-filtersBtn")) {
          return false;
        }
        return !!(
          target.closest(".MarketPanel-body") ||
          target.closest(".ecu-peer-page-dots")
        );
      },
    });
  }, [phoneUi, expanded]);

  const side =
    facet === "sale"
      ? "sale"
      : facet === "wanted"
        ? "buy"
        : facet === "giveaway"
          ? "giveaway"
          : facet === "trade"
            ? "trade"
            : "all";
  let rows = filterMarketListings(flat, {
    query,
    side,
    canAfford,
    inMyBag: haveStock,
    nearOnly,
    gold,
    bagNames,
    friendNames: friends,
    merchantName: merchantFilter,
    formatServer: formatMarketServer,
  });
  rows = sortMarketListings(rows, friends);
  const favoriteSet: Record<string, boolean> = Object.create(null);
  for (let i = 0; i < favoriteKeys.length; i++) {
    favoriteSet[favoriteKeys[i]] = true;
  }
  let groups = sortMarketGroups(
    groupMarketListings(rows),
    groupSort,
    favoriteSet,
  );
  if (favOnly) {
    const favGroups: MarketItemGroup[] = [];
    for (let i = 0; i < groups.length; i++) {
      if (favoriteSet[groups[i].key]) favGroups.push(groups[i]);
    }
    groups = favGroups;
  }
  const toggleFavorite = (key: string) => {
    const next = favoriteKeys.slice();
    const idx = next.indexOf(key);
    if (idx >= 0) next.splice(idx, 1);
    else next.push(key);
    setFavoriteKeys(next);
    patchSettings({ marketFavoriteKeys: next });
  };
  const searchSug = buildMarketSearchSuggestions({
    query,
    rows: flat,
    formatServer: formatMarketServer,
  });

  const focusGroup: MarketItemGroup | null = (() => {
    if (!focusKey) return null;
    for (let i = 0; i < groups.length; i++) {
      if (groups[i].key === focusKey) return groups[i];
    }
    return null;
  })();

  const runOffer = async (row: MarketListingRow, takeAll?: boolean) => {
    if (row.merchantStatus === "you") return;
    if (!canActOnListing(row)) {
      travelToListing(row);
      return;
    }
    await actOnMarketListing({
      row,
      entities: props.entities,
      observing,
      takeAll,
    });
  };

  const rawBag: Array<{
    slot: number;
    name: string;
    q?: number;
    level?: number;
    p?: string | null;
    data?: string;
    skin?: string;
  }> = [];
  const rawItems = observing && observing.items ? observing.items : [];
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i];
    if (!it || !it.name) continue;
    const data =
      typeof (it as { data?: unknown }).data === "string" &&
      String((it as { data?: unknown }).data).trim()
        ? String((it as { data?: unknown }).data).trim()
        : undefined;
    rawBag.push({
      slot: i,
      name: String(it.name),
      q: it.q,
      level: it.level,
      p: it.p != null ? String(it.p) : null,
      ...(data ? { data } : {}),
      skin: it.skin != null ? String(it.skin) : undefined,
    });
  }
  const bagStacks = collapseMarketBagStacks(rawBag);

  const standOpen = !!(
    ownEntity &&
    ownEntity.stand != null &&
    ownEntity.stand !== false &&
    ownEntity.stand !== ""
  );

  const selectedBag: MarketBagStack | null = (() => {
    if (!bagStackKey) return null;
    for (let i = 0; i < bagStacks.length; i++) {
      const s = bagStacks[i];
      if (
        marketBagStackKey({
          name: s.name,
          level: s.level,
          p: s.p,
          data: s.data,
        }) === bagStackKey
      ) {
        return s;
      }
    }
    return null;
  })();

  const offerCard = (row: MarketListingRow, stackCount = 1) => {
    const own = row.merchantStatus === "you";
    const statusChips: any[] = [];
    if (row.merchantStatus === "inRange") {
      statusChips.push(
        e("span", { key: "n", className: "MarketPanel-chip near" }, "near"),
      );
    }
    if (own) {
      statusChips.push(
        e("span", { key: "y", className: "MarketPanel-chip" }, "you"),
      );
    }
    if (friends[row.merchant.toLowerCase()]) {
      statusChips.push(
        e("span", { key: "p", className: "MarketPanel-chip party" }, "party"),
      );
    }
    if (stackCount > 1) {
      statusChips.push(
        e(
          "span",
          {
            key: "x",
            className: "MarketPanel-chip stack",
            title: stackCount + " identical stand slots",
          },
          "×" + stackCount,
        ),
      );
    }
    const loc = offerLocationMeta(row, observing, clock);
    const place = [loc.server, loc.map].filter(Boolean).join(" · ");
    const giveLeft = row.giveaway
      ? formatGiveawayTimeLeft(row.giveawayMinutes, row.lastRefreshedAt, clock)
      : "";
    const wantQ =
      row.tradeOffer && row.want && row.want.q != null && row.want.q > 0
        ? row.want.q | 0
        : row.tradeOffer
          ? 1
          : 0;
    const offerQ =
      row.tradeOffer && row.q != null && row.q > 0 ? row.q | 0 : row.tradeOffer ? 1 : 0;
    const ratioLabel =
      row.tradeOffer ? formatTradeOfferRatio(wantQ, offerQ) : "";
    const priceLabel = row.giveaway
      ? giveLeft || "free"
      : row.tradeOffer
        ? ratioLabel || "swap"
        : formatTradeGold(row.price);
    const priceTitle = row.giveaway
      ? giveLeft
        ? giveLeft + " left"
        : "Giveaway"
      : row.tradeOffer
        ? "Give " +
          (formatTradeWantLabel(
            row.want
              ? { ...row.want, q: wantQ }
              : { name: "item", q: wantQ },
          ) || "item") +
          ", get " +
          (offerQ > 1 ? offerQ + "× " : "") +
          itemLabel(row.name, row.level, row.p)
        : undefined;
    const metaCell = (kind: string, text: string, title?: string) =>
      text
        ? e(
            "span",
            {
              className: "MarketPanel-offerMetaCell is-" + kind,
              title: title || text,
            },
            text,
          )
        : e("span", {
            className: "MarketPanel-offerMetaCell is-" + kind + " is-empty",
            "aria-hidden": true,
          });
    const moreActions: MarketOfferMenuAction[] = [];
    if (own) {
      if (!row.giveaway && !row.tradeOffer) {
        // Reprice stays as the primary button; overflow is Delist only.
        moreActions.push({
          id: "delist",
          label: "Delist",
          title: "Unequip slot — returns item to bag",
          disabled: !gearEditable,
          run: () => {
            delistOwnMarketListing({ row, observing });
          },
        });
      }
    } else if (!row.buyOrder && !row.giveaway && !row.tradeOffer) {
      moreActions.push({
        id: "mirror",
        label: "Mirror price",
        title: "List from bag at this price",
        disabled: !gearEditable,
        run: () => {
          void mirrorOrUndercutListing({
            row,
            observing,
            mode: "mirror",
          });
        },
      });
      moreActions.push({
        id: "undercut",
        label: "Undercut (−1)",
        title: "List from bag at price − 1",
        disabled: !gearEditable,
        run: () => {
          void mirrorOrUndercutListing({
            row,
            observing,
            mode: "undercut",
          });
        },
      });
    }

    const openMore = (clientX: number, clientY: number) => {
      if (!moreActions.length) return;
      showMarketOfferMenu({ clientX, clientY, actions: moreActions });
    };

    const primaryLabel = own
      ? row.giveaway || row.tradeOffer
        ? "Delist"
        : "Reprice"
      : actionLabel(row);
    const primaryClass =
      "MarketPanel-rowAct is-primary " +
      (own
        ? row.giveaway || row.tradeOffer
          ? ""
          : "is-sell"
        : row.giveaway
          ? "is-give"
          : row.tradeOffer
            ? "is-trade"
            : row.buyOrder
              ? "is-sell"
              : "is-buy");
    const primaryDisabled = own ? !gearEditable : false;
    const onPrimary = (ev: any) => {
      if (own) {
        if (row.giveaway || row.tradeOffer) {
          delistOwnMarketListing({ row, observing });
        } else {
          void repriceOwnMarketListing({ row, observing });
        }
        return;
      }
      void runOffer(row, !!(ev && ev.shiftKey));
    };

    const wantNameShort = row.want
      ? itemLabel(row.want.name, row.want.level, row.want.p)
      : "";
    const offerNameShort = itemLabel(row.name, row.level, row.p);
    const tradePriceTitle = row.tradeOffer
      ? own
        ? "You ask for " +
          (formatTradeWantLabel(
            row.want
              ? { ...row.want, q: wantQ }
              : { name: "item", q: wantQ },
          ) || "item") +
          ", offer " +
          (offerQ > 1 ? offerQ + "× " : "") +
          offerNameShort
        : priceTitle
      : priceTitle;

    const actButtons = e(
      "div",
      { className: "MarketPanel-offerActs" },
      moreActions.length
        ? e(
            "button",
            {
              type: "button",
              className: "MarketPanel-rowMore",
              title: "More actions (also right-click)",
              "aria-label": "More actions",
              onClick: (ev: any) => {
                ev.preventDefault();
                ev.stopPropagation();
                const r = (
                  ev.currentTarget as HTMLElement
                ).getBoundingClientRect();
                openMore(r.left, r.bottom + 2);
              },
            },
            "⋯",
          )
        : null,
      e(
        "button",
        {
          type: "button",
          className: primaryClass,
          disabled: primaryDisabled,
          title: own
            ? row.giveaway || row.tradeOffer
              ? "Unequip slot — returns item to bag"
              : "Change price (delist + relist)"
            : tradePriceTitle || undefined,
          onClick: onPrimary,
        },
        primaryLabel,
      ),
    );

    if (row.tradeOffer && row.want) {
      const metaBits = [place, loc.cache].filter(Boolean).join(" · ");
      return e(
        "div",
        {
          key: row.merchant + ":" + row.slot + ":" + (row.rid || ""),
          className: "MarketPanel-offer is-trade" + (own ? " is-own" : ""),
          title: loc.cacheTip || tradePriceTitle,
          onContextMenu: (ev: any) => {
            if (!moreActions.length) return;
            ev.preventDefault();
            ev.stopPropagation();
            openMore(ev.clientX, ev.clientY);
          },
        },
        e(
          "div",
          { className: "MarketPanel-tradeCompact" },
          e(
            "div",
            {
              className: "MarketPanel-tradeSwap",
              title: tradePriceTitle,
            },
            e(
              "div",
              {
                className: "MarketPanel-tradeSwapSide is-give",
                title:
                  (own ? "Ask · " : "Give · ") +
                  (formatTradeWantLabel({ ...row.want, q: wantQ }) ||
                    row.want.name),
              },
              marketItemIcon(row.want.name, {
                level: row.want.level,
                p: row.want.p,
                data: row.want.data,
                size: 26,
                q: wantQ,
                forceShowQ: true,
              }),
            ),
            e(
              "div",
              { className: "MarketPanel-tradeSwapMid" },
              ratioLabel
                ? e(
                    "span",
                    { className: "MarketPanel-tradeSwapRatio" },
                    ratioLabel,
                  )
                : e(
                    "span",
                    {
                      className: "MarketPanel-tradeSwapArrow",
                      "aria-hidden": true,
                    },
                    "→",
                  ),
            ),
            e(
              "div",
              {
                className: "MarketPanel-tradeSwapSide is-get",
                title:
                  (own ? "Offer · " : "Get · ") +
                  (offerQ > 1 ? offerQ + "× " : "") +
                  offerNameShort,
              },
              marketItemIcon(row.name, {
                level: row.level,
                p: row.p,
                data: row.data,
                size: 26,
                q: offerQ,
                forceShowQ: true,
              }),
            ),
          ),
          e(
            "div",
            { className: "MarketPanel-tradeCompactBody" },
            e(
              "div",
              { className: "MarketPanel-tradeCompactWho" },
              e("span", { className: "MarketPanel-whoName" }, row.merchant),
              loc.distance
                ? e(
                    "span",
                    {
                      className: "MarketPanel-whoDist",
                      title: loc.distance,
                    },
                    loc.distance,
                  )
                : null,
              statusChips.length
                ? e("span", { className: "MarketPanel-chips" }, statusChips)
                : null,
            ),
            e(
              "div",
              {
                className: "MarketPanel-tradeCompactNames",
                title: tradePriceTitle,
              },
              e("span", { className: "is-give" }, wantNameShort),
              e("span", { className: "is-sep" }, " → "),
              e("span", { className: "is-get" }, offerNameShort),
            ),
            metaBits
              ? e(
                  "div",
                  {
                    className: "MarketPanel-tradeCompactMeta",
                    title: loc.cacheTip || metaBits,
                  },
                  metaBits,
                )
              : null,
          ),
          actButtons,
        ),
      );
    }

    return e(
      "div",
      {
        key: row.merchant + ":" + row.slot + ":" + (row.rid || ""),
        className:
          "MarketPanel-offer" +
          (own ? " is-blocked" : "") +
          (row.giveaway
            ? " is-give"
            : row.buyOrder
              ? " is-want"
              : " is-sale"),
        title: loc.cacheTip,
        onContextMenu: (ev: any) => {
          if (!moreActions.length) return;
          ev.preventDefault();
          ev.stopPropagation();
          openMore(ev.clientX, ev.clientY);
        },
      },
      e(
        "div",
        { className: "MarketPanel-offerTop" },
        e(
          "div",
          { className: "MarketPanel-who" },
          e("span", { className: "MarketPanel-whoName" }, row.merchant),
          loc.distance
            ? e(
                "span",
                {
                  className: "MarketPanel-whoDist",
                  title: loc.distance,
                },
                loc.distance,
              )
            : null,
          statusChips.length
            ? e("span", { className: "MarketPanel-chips" }, statusChips)
            : null,
        ),
        e(
          "div",
          {
            className: "MarketPanel-price",
            title: priceTitle,
          },
          priceLabel,
        ),
      ),
      e(
        "div",
        { className: "MarketPanel-offerMeta" },
        metaCell("place", place),
        row.giveaway
          ? e(
              "button",
              {
                type: "button",
                className: "MarketPanel-offerEntrants",
                title:
                  (row.giveawayNames && row.giveawayNames.length
                    ? "Show participants"
                    : "Participants") +
                  (loc.qty ? " · " + loc.qty : ""),
                onClick: (ev: any) => {
                  ev.preventDefault();
                  ev.stopPropagation();
                  const r = (
                    ev.currentTarget as HTMLElement
                  ).getBoundingClientRect();
                  showGiveawayParticipants({
                    clientX: r.left,
                    clientY: r.bottom + 2,
                    merchant: row.merchant,
                    names: row.giveawayNames ? row.giveawayNames.slice() : [],
                  });
                },
              },
              loc.qty || "0 in",
            )
          : metaCell(
              "qty",
              loc.qty,
              loc.qty ? "Quantity " + loc.qty : undefined,
            ),
      ),
      e(
        "div",
        { className: "MarketPanel-offerFoot" },
        e(
          "span",
          {
            className:
              "MarketPanel-offerCache" + (loc.cache ? "" : " is-empty"),
            title: loc.cacheTip,
          },
          loc.cache || "",
        ),
        actButtons,
      ),
    );
  };

  const tradeMerchantCard = (group: {
    key: string;
    merchant: string;
    row: MarketListingRow;
    stacks: Array<{
      key: string;
      row: MarketListingRow;
      count: number;
      rows: MarketListingRow[];
      ratio: { give: number; get: number } | null;
    }>;
    listingCount: number;
  }) => {
    const row = group.row;
    const own = row.merchantStatus === "you";
    const loc = offerLocationMeta(row, observing, clock);
    const place = [loc.server, loc.map].filter(Boolean).join(" · ");
    const metaBits = [place, loc.cache].filter(Boolean).join(" · ");
    const statusChips: any[] = [];
    if (row.merchantStatus === "inRange") {
      statusChips.push(
        e("span", { key: "n", className: "MarketPanel-chip near" }, "near"),
      );
    }
    if (own) {
      statusChips.push(
        e("span", { key: "y", className: "MarketPanel-chip" }, "you"),
      );
    }
    if (friends[row.merchant.toLowerCase()]) {
      statusChips.push(
        e("span", { key: "p", className: "MarketPanel-chip party" }, "party"),
      );
    }
    if (group.listingCount > 1) {
      statusChips.push(
        e(
          "span",
          {
            key: "nlist",
            className: "MarketPanel-chip stack",
            title: group.listingCount + " stand slots",
          },
          group.listingCount + " slots",
        ),
      );
    }
    const primaryLabel = own ? null : actionLabel(row);
    const onMerchantPrimary = (ev: any) => {
      if (own) return;
      void runOffer(row, !!(ev && ev.shiftKey));
    };
    return e(
      "div",
      {
        key: group.key,
        className: "MarketPanel-offer is-trade is-merchant" + (own ? " is-own" : ""),
        title: loc.cacheTip,
      },
      e(
        "div",
        { className: "MarketPanel-tradeMerchantHead" },
        e(
          "div",
          { className: "MarketPanel-tradeCompactWho" },
          e("span", { className: "MarketPanel-whoName" }, group.merchant),
          loc.distance
            ? e(
                "span",
                { className: "MarketPanel-whoDist", title: loc.distance },
                loc.distance,
              )
            : null,
          statusChips.length
            ? e("span", { className: "MarketPanel-chips" }, statusChips)
            : null,
        ),
        primaryLabel
          ? e(
              "div",
              { className: "MarketPanel-offerActs" },
              e(
                "button",
                {
                  type: "button",
                  className: "MarketPanel-rowAct is-primary is-trade",
                  onClick: onMerchantPrimary,
                },
                primaryLabel,
              ),
            )
          : null,
        metaBits
          ? e("div", { className: "MarketPanel-tradeCompactMeta" }, metaBits)
          : null,
      ),
      e(
        "div",
        { className: "MarketPanel-tradeMerchantStacks" },
        group.stacks.map((stack) => {
          const srow = stack.row;
          const want = srow.want;
          if (!want) return null;
          const wantQ =
            want.q != null && want.q > 0 ? want.q | 0 : 1;
          const offerQ = srow.q != null && srow.q > 0 ? srow.q | 0 : 1;
          const ratio =
            stack.ratio ||
            ({ give: wantQ, get: offerQ } as { give: number; get: number });
          const ratioLabel = ratio.give + "∶" + ratio.get;
          const wantName = itemLabel(want.name, want.level, want.p);
          const offerName = itemLabel(srow.name, srow.level, srow.p);
          const tip =
            wantName +
            " → " +
            offerName +
            " · " +
            wantQ +
            "↔" +
            offerQ +
            (ratioLabel && ratioLabel !== wantQ + "∶" + offerQ
              ? " · " + ratioLabel
              : "") +
            (stack.count > 1 ? " · " + stack.count + " slots" : "");
          const onStackAct = (ev: any) => {
            if (own) {
              delistOwnMarketListing({ row: srow, observing });
              return;
            }
            void runOffer(srow, !!(ev && ev.shiftKey));
          };
          const slotCountLabel =
            stack.count > 1 ? stack.count + " slots" : "";
          const actLabel = own ? "Delist" : actionLabel(srow);
          return e(
            "div",
            {
              key: stack.key,
              className:
                "MarketPanel-tradeStackRow" + (own ? " is-own" : ""),
              "aria-label": tip,
            },
            e(
              "div",
              { className: "MarketPanel-tradeSwap" },
              e(
                "div",
                { className: "MarketPanel-tradeSwapSide is-give" },
                marketItemIcon(want.name, {
                  level: want.level,
                  p: want.p,
                  data: want.data,
                  size: 24,
                  q: wantQ,
                  forceShowQ: true,
                }),
              ),
              e(
                "span",
                {
                  className: "MarketPanel-tradeStackWant",
                  "aria-label": own
                    ? "Ask · " + wantName + " (" + want.name + ")"
                    : "Give " + wantName + " (" + want.name + ")",
                  title: wantName + " (" + want.name + ")",
                },
                e("span", { className: "MarketPanel-tradeStackWantName" }, wantName),
                e("span", { className: "MarketPanel-itemKey" }, want.name),
              ),
              e(
                "div",
                { className: "MarketPanel-tradeSwapMid" },
                e("span", { className: "MarketPanel-tradeSwapRatio" }, ratioLabel),
              ),
              e(
                "div",
                { className: "MarketPanel-tradeSwapSide is-get" },
                marketItemIcon(srow.name, {
                  level: srow.level,
                  p: srow.p,
                  data: srow.data,
                  size: 24,
                  q: offerQ,
                  forceShowQ: true,
                }),
              ),
              e(
                "span",
                {
                  className: "MarketPanel-tradeStackWant is-get",
                  "aria-label": own
                    ? "Offer · " +
                      itemLabel(srow.name, srow.level, srow.p) +
                      " (" +
                      srow.name +
                      ")"
                    : "Get " +
                      itemLabel(srow.name, srow.level, srow.p) +
                      " (" +
                      srow.name +
                      ")",
                  title:
                    itemLabel(srow.name, srow.level, srow.p) +
                    " (" +
                    srow.name +
                    ")",
                },
                e(
                  "span",
                  { className: "MarketPanel-tradeStackWantName" },
                  itemLabel(srow.name, srow.level, srow.p),
                ),
                e("span", { className: "MarketPanel-itemKey" }, srow.name),
              ),
            ),
            e(
              "span",
              {
                className:
                  "MarketPanel-tradeStackCount" +
                  (slotCountLabel ? "" : " is-empty"),
                title: slotCountLabel
                  ? stack.count + " identical stand slots"
                  : undefined,
                "aria-hidden": slotCountLabel ? undefined : true,
              },
              slotCountLabel,
            ),
            e(
              "button",
              {
                type: "button",
                className:
                  "MarketPanel-rowAct is-primary " +
                  (own ? "" : "is-trade"),
                disabled: own ? !gearEditable : false,
                title: own
                  ? "Unequip this stand slot"
                  : tip,
                onClick: onStackAct,
              },
              actLabel,
            ),
          );
        }),
      ),
    );
  };

  const marketBody =
    groups.length === 0
      ? e(
          "div",
          { className: "MarketPanel-empty" },
          e("strong", null, "Nothing matches"),
          "Try clearing filters or search.",
        )
      : e(
          "div",
          { className: "MarketPanel-itemGrid" },
          groups.map((g: MarketItemGroup) => {
            const dual = marketGroupHasBothPrices(g);
            const arb = marketGroupHasArb(g);
            const on = focusKey === g.key;
            const isFav = !!favoriteSet[g.key];
            const bankQ = bankQtyFor(bankQtyIndex, {
              name: g.name,
              level: g.level,
              p: g.p,
              data: g.data,
            });
            return e(
              "div",
              {
                key: g.key,
                className:
                  "MarketPanel-itemCard" +
                  (dual ? " is-dual" : "") +
                  (g.giveaways.length ? " is-give" : "") +
                  (arb ? " is-arb" : "") +
                  (isFav ? " is-fav" : "") +
                  (on ? " is-on" : ""),
              },
              e(
                "button",
                {
                  type: "button",
                  className:
                    "MarketPanel-itemCard__fav" + (isFav ? " is-on" : ""),
                  title: isFav ? "Unfavorite" : "Favorite",
                  onClick: (ev: any) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    toggleFavorite(g.key);
                  },
                },
                isFav ? "★" : "☆",
              ),
              e(
                "button",
                {
                  type: "button",
                  className: "MarketPanel-itemCard__hit",
                  onClick: () => setFocusKey(g.key),
                },
                e(
                  "div",
                  { className: "MarketPanel-itemCard__top" },
                  e(
                    "div",
                    { className: "MarketPanel-itemCard__iconCol" },
                    marketItemIcon(g.name, {
                      level: g.level,
                      p: g.p,
                      data: g.data,
                      size: phoneUi ? 36 : 48,
                      bankQ,
                      title:
                        itemLabel(g.name, g.level, g.p) +
                        (g.data ? " · " + g.data : "") +
                        (bankQ > 0 ? " · Bank ×" + bankQ : ""),
                    }),
                    e(
                      "div",
                      { className: "MarketPanel-itemKey", title: g.name },
                      g.name,
                    ),
                  ),
                  e(
                    "div",
                    { className: "MarketPanel-itemCard__counts" },
                    e(
                      "span",
                      {
                        className: "s" + (g.sales.length ? "" : " dim"),
                      },
                      g.sales.length + "S",
                    ),
                    e(
                      "span",
                      {
                        className: "b" + (g.wants.length ? "" : " dim"),
                      },
                      g.wants.length + "B",
                    ),
                    e(
                      "span",
                      {
                        className: "g" + (g.giveaways.length ? "" : " dim"),
                      },
                      g.giveaways.length + "G",
                    ),
                    e(
                      "span",
                      {
                        className:
                          "t" + (g.tradeOffers.length ? "" : " dim"),
                      },
                      g.tradeOffers.length + "T",
                    ),
                  ),
                ),
                e(
                  "div",
                  { className: "nm" },
                  itemLabel(g.name, g.level, g.p),
                ),
                e(
                  "div",
                  { className: "MarketPanel-itemCard__prices" },
                  e(
                    "div",
                    { className: "row-p" },
                    e("span", { className: "lbl" }, "Sell"),
                    e(
                      "span",
                      {
                        className:
                          "val " + (g.bestSale != null ? "sell" : "none"),
                      },
                      g.bestSale != null ? formatTradeGold(g.bestSale) : "—",
                    ),
                  ),
                  e(
                    "div",
                    { className: "row-p" },
                    e("span", { className: "lbl" }, "Buy"),
                    e(
                      "span",
                      {
                        className:
                          "val " + (g.bestWant != null ? "buy" : "none"),
                      },
                      g.bestWant != null ? formatTradeGold(g.bestWant) : "—",
                    ),
                  ),
                  g.giveaways.length
                    ? e(
                        "div",
                        { className: "row-p" },
                        e("span", { className: "lbl" }, "Give"),
                        e(
                          "span",
                          { className: "val give" },
                          g.giveaways.length + " free",
                        ),
                      )
                    : null,
                ),
              ),
            );
          }),
        );

  const bestBuy = focusGroup ? nextBest(focusGroup.rows, "buy") : null;
  const bestSell = focusGroup ? nextBest(focusGroup.rows, "sell") : null;
  const tradeMerchants = focusGroup
    ? groupTradeOffersByMerchant(focusGroup.tradeOffers)
    : [];
  const focusBankQ = focusGroup
    ? bankQtyFor(bankQtyIndex, {
        name: focusGroup.name,
        level: focusGroup.level,
        p: focusGroup.p,
        data: focusGroup.data,
      })
    : 0;

  const focusPane = focusGroup
    ? [
        e(
          "div",
          { key: "ph", className: "MarketPanel-ph" },
          "Focus ",
          e("em", null, focusGroup.rows.length + " offers"),
        ),
        e(
          "div",
          { key: "top", className: "MarketPanel-focusTop" },
          e(
            "div",
            { className: "MarketPanel-focusHead" },
            marketItemIcon(focusGroup.name, {
              level: focusGroup.level,
              p: focusGroup.p,
              data: focusGroup.data,
              size: 40,
              bankQ: focusBankQ,
              title:
                itemLabel(focusGroup.name, focusGroup.level, focusGroup.p) +
                (focusGroup.data ? " · " + focusGroup.data : "") +
                (focusBankQ > 0 ? " · Bank ×" + focusBankQ : ""),
            }),
            e(
              "div",
              { className: "MarketPanel-focusHeadText" },
              e(
                "div",
                { className: "MarketPanel-focusTitleRow" },
                e(
                  "h2",
                  null,
                  itemLabel(focusGroup.name, focusGroup.level, focusGroup.p),
                ),
                e(
                  "button",
                  {
                    type: "button",
                    className:
                      "MarketPanel-favBtn" +
                      (favoriteSet[focusGroup.key] ? " is-on" : ""),
                    title: favoriteSet[focusGroup.key]
                      ? "Unfavorite"
                      : "Favorite",
                    onClick: () => toggleFavorite(focusGroup.key),
                  },
                  favoriteSet[focusGroup.key] ? "★" : "☆",
                ),
              ),
              e(
                "div",
                { className: "sub" },
                focusGroup.sales.length +
                  " selling · " +
                  focusGroup.wants.length +
                  " buying" +
                  (focusGroup.giveaways.length
                    ? " · " + focusGroup.giveaways.length + " giveaways"
                    : "") +
                  (focusBankQ > 0 ? " · Bank ×" + focusBankQ : ""),
              ),
            ),
          ),
          e(
            "div",
            { className: "MarketPanel-dealBar" },
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--gold",
                disabled: !bestBuy,
                onClick: () => {
                  if (bestBuy) void runOffer(bestBuy);
                },
              },
              bestBuy
                ? "Buy best · " + formatTradeGold(bestBuy.price)
                : "Buy best",
            ),
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--sell",
                disabled: !bestSell,
                onClick: () => {
                  if (bestSell) void runOffer(bestSell);
                },
              },
              bestSell
                ? "Sell best · " + formatTradeGold(bestSell.price)
                : "Sell best",
            ),
            e(
              "p",
              { className: "hint" },
              (bestBuy
                ? bestBuy.merchant + " sells @ " + formatTradeGold(bestBuy.price)
                : "No buyable sales") +
                " · " +
                (bestSell
                  ? bestSell.merchant +
                    " wants @ " +
                    formatTradeGold(bestSell.price)
                  : bagNames[focusGroup.name.toLowerCase()]
                    ? "No buy orders"
                    : "Not in bag") +
                (focusBankQ > 0 ? " · Bank ×" + focusBankQ : ""),
            ),
          ),
        ),
          e(
          "div",
          {
            key: "offers",
            className: "MarketPanel-focusOffers",
          },
          focusGroup.giveaways.length
            ? e(
                "div",
                {
                  key: "gives",
                  className: "MarketPanel-focusGives",
                },
                e(
                  "div",
                  { className: "MarketPanel-focusColH" },
                  e("span", { className: "gives" }, "Gives"),
                  e("em", null, String(focusGroup.giveaways.length)),
                ),
                e(
                  "div",
                  { className: "MarketPanel-focusGivesList" },
                  focusGroup.giveaways
                    .slice()
                    .sort((a, b) => {
                      const am = a.giveawayMinutes;
                      const bm = b.giveawayMinutes;
                      if (am != null && bm != null && am !== bm) return am - bm;
                      if (am != null && bm == null) return -1;
                      if (am == null && bm != null) return 1;
                      return (a.giveawayEntries || 0) - (b.giveawayEntries || 0);
                    })
                    .map(offerCard),
                ),
              )
            : null,
          tradeMerchants.length
            ? e(
                "div",
                {
                  key: "trades",
                  className: "MarketPanel-focusTrades",
                },
                e(
                  "div",
                  { className: "MarketPanel-focusColH" },
                  e("span", { className: "trades" }, "Trades"),
                  e(
                    "em",
                    {
                      title:
                        (focusGroup ? focusGroup.tradeOffers.length : 0) +
                        " listing" +
                        ((focusGroup ? focusGroup.tradeOffers.length : 0) === 1
                          ? ""
                          : "s") +
                        " · " +
                        tradeMerchants.length +
                        " merchant" +
                        (tradeMerchants.length === 1 ? "" : "s"),
                    },
                    String(tradeMerchants.length),
                  ),
                ),
                e(
                  "div",
                  { className: "MarketPanel-focusTradesList" },
                  tradeMerchants.map((g) => tradeMerchantCard(g)),
                ),
              )
            : null,
          e(
            "div",
            { key: "trade", className: "MarketPanel-focusTrade" },
            e(
              "div",
              { className: "MarketPanel-focusCol MarketPanel-focusCol--sells" },
              e(
                "div",
                { className: "MarketPanel-focusColH" },
                e("span", { className: "sells" }, "Sells"),
                e("em", null, String(focusGroup.sales.length)),
              ),
              e(
                "div",
                { className: "MarketPanel-focusColList" },
                focusGroup.sales.length
                  ? focusGroup.sales
                      .slice()
                      .sort((a, b) => a.price - b.price)
                      .map(offerCard)
                  : e(
                      "div",
                      { className: "MarketPanel-focusColEmpty" },
                      "No sell offers",
                    ),
              ),
            ),
            e(
              "div",
              { className: "MarketPanel-focusCol" },
              e(
                "div",
                { className: "MarketPanel-focusColH" },
                e("span", { className: "wants" }, "Wants"),
                e("em", null, String(focusGroup.wants.length)),
              ),
              e(
                "div",
                { className: "MarketPanel-focusColList" },
                focusGroup.wants.length
                  ? focusGroup.wants
                      .slice()
                      .sort((a, b) => b.price - a.price)
                      .map(offerCard)
                  : e(
                      "div",
                      { className: "MarketPanel-focusColEmpty" },
                      "No buy orders",
                    ),
              ),
            ),
          ),
        ),
      ]
    : phoneUi
      ? null
      : [
          e("div", { key: "ph", className: "MarketPanel-ph" }, "Focus"),
          e(
            "div",
            { key: "empty", className: "MarketPanel-empty" },
            e("strong", null, "No item selected"),
            "Pick a card in the market grid, a bag stack, or a stand slot.",
          ),
        ];

  const filterActive = nearOnly || canAfford || haveStock || favOnly;

  return e(
    "div",
    {
      ref: rootRef,
      className:
        "MarketPanel" +
        (phoneUi ? " is-phone" : "") +
        (expanded ? " is-expanded" : "") +
        (filtersOpen ? " is-filters-open" : "") +
        (phoneUi && youOpen ? " is-you-open" : ""),
      "data-ecu-tour": "market-panel",
    },
    e(
      "div",
      { className: "MarketPanel-head", ref: headRef },
      e("h1", { className: "MarketPanel-title" }, "Market"),
      e(
        "div",
        { className: "MarketPanel-pill" },
        formatTradeGold(gold) +
          " gold" +
          (catalogMerchants.length
            ? " · " + catalogMerchants.length + " catalog"
            : catalogLoading
              ? " · catalog…"
              : "") +
          (travel ? " · Travel → " + travel.name : "") +
          (catalogMsg ? " · " + catalogMsg : ""),
      ),
      travel
        ? e(
            "button",
            {
              type: "button",
              className: "MarketPanel-btn MarketPanel-btn--ghost",
              onClick: () => cancelMarketTravel("Travel cancelled"),
            },
            "Cancel travel",
          )
        : null,
      !phoneUi
        ? e(PanelExpandButton, {
            expanded,
            onToggle: () => setExpanded(!expanded),
            expandTitle: "Expand market",
            restoreTitle: "Restore market size",
            className: "MarketPanel-expand",
          })
        : null,
      e(
        "button",
        {
          type: "button",
          className: "MarketPanel-btn MarketPanel-btn--ghost",
          disabled: catalogLoading,
          onClick: () => {
            void refreshCatalog();
          },
          title: pulledAt ? "Catalog " + String(pulledAt) : "Refresh catalog",
        },
        catalogLoading ? "…" : phoneUi ? "↻" : "Refresh",
      ),
    ),
    e(
      "div",
      {
        className: "MarketPanel-tools",
        "data-ecu-tour": "market-tools",
      },
      e(QuerySearchField, {
        value: query,
        onChange: (next: string) => applyQuery(next),
        placeholder: phoneUi
          ? "Search market…"
          : "Search · item: · merchant: · is:sell · OR…",
        suggestions: searchSug,
        trailingOps: [
          "item",
          "merchant",
          "mer",
          "title",
          "stat",
          "attr",
          "has",
          "is",
          "level",
          "price",
          "map",
          "server",
        ],
        trailingAliases: { mer: "merchant" },
        onClear: () => setMerchantFilter(null),
      }),
      !phoneUi
        ? e(
            "div",
            { className: "MarketPanel-seg" },
            MARKET_FACET_PAGES.map((p) =>
              e(
                "button",
                {
                  type: "button",
                  key: p.key,
                  className: facet === p.key ? "is-on" : "",
                  onClick: () =>
                    applyToggleSync({
                      facet: p.key,
                      nearOnly,
                      canAfford,
                      haveStock,
                    }),
                },
                p.label,
              ),
            ),
          )
        : null,
      !phoneUi
        ? e(
            "div",
            { className: "MarketPanel-togs" },
            e(
              "label",
              { className: "MarketPanel-tog" },
              e("input", {
                type: "checkbox",
                checked: nearOnly,
                onChange: (ev: any) =>
                  applyToggleSync({
                    facet,
                    nearOnly: !!ev.target.checked,
                    canAfford,
                    haveStock,
                  }),
              }),
              "Near",
            ),
            e(
              "label",
              { className: "MarketPanel-tog" },
              e("input", {
                type: "checkbox",
                checked: canAfford,
                onChange: (ev: any) =>
                  applyToggleSync({
                    facet,
                    nearOnly,
                    canAfford: !!ev.target.checked,
                    haveStock,
                  }),
              }),
              "Afford",
            ),
            e(
              "label",
              { className: "MarketPanel-tog" },
              e("input", {
                type: "checkbox",
                checked: haveStock,
                onChange: (ev: any) =>
                  applyToggleSync({
                    facet,
                    nearOnly,
                    canAfford,
                    haveStock: !!ev.target.checked,
                  }),
              }),
              "Have",
            ),
            e(
              "label",
              { className: "MarketPanel-tog" },
              e("input", {
                type: "checkbox",
                checked: favOnly,
                onChange: (ev: any) => setFavOnly(!!ev.target.checked),
              }),
              "Fav",
            ),
          )
        : null,
    ),
    e(
      "div",
      { className: "MarketPanel-body", ref: bodyRef },
      e(
        "div",
        {
          className:
            "MarketPanel-you" +
            (phoneUi ? (youOpen ? " is-open" : " is-collapsed") : ""),
          "data-ecu-tour": "market-you",
        },
        phoneUi
          ? e(
              "button",
              {
                type: "button",
                className: "MarketPanel-youToggle",
                "aria-expanded": youOpen ? "true" : "false",
                onClick: () => setYouOpen(!youOpen),
              },
              e(
                "span",
                { className: "MarketPanel-youToggle-label" },
                observing
                  ? youOpen
                    ? "Hide bag & stand"
                    : "Bag & stand" +
                      (bagStacks.length
                        ? " · " + bagStacks.length + " stacks"
                        : bagSynced
                          ? " · empty"
                          : " · syncing…")
                  : "Bag & stand · observe a character",
              ),
              e(
                "span",
                { className: "MarketPanel-youToggle-chevron", "aria-hidden": true },
                youOpen ? "▴" : "▾",
              ),
            )
          : null,
        e(
          "div",
          { className: "MarketPanel-youBag" },
          e(
            "div",
            { className: "MarketPanel-ph" },
            "Bag ",
            e(
              "em",
              null,
              bagStacks.length
                ? bagStacks.length + " stacks"
                : bagSynced
                  ? "empty"
                  : "syncing…",
            ),
          ),
          bagStacks.length
            ? e(
                "div",
                { className: "MarketPanel-youBagScroll" },
                e(
                  "div",
                  { className: "MarketPanel-slotGrid" },
                  bagStacks.map((b: MarketBagStack) => {
                  const key = marketBagStackKey({
                    name: b.name,
                    level: b.level,
                    p: b.p,
                    data: b.data,
                  });
                  const label = itemInstanceLabel(b.name, {
                    level: b.level,
                    p: b.p != null ? b.p : undefined,
                  });
                  const tip =
                    label +
                    (b.data ? " · " + b.data : "") +
                    (b.q > 1 ? " ×" + b.q : "") +
                    (b.slotCount > 1
                      ? " · " + b.slotCount + " slots"
                      : "") +
                    (() => {
                      const bq = bankQtyFor(bankQtyIndex, {
                        name: b.name,
                        level: b.level,
                        p: b.p,
                        data: b.data,
                      });
                      return bq > 0 ? " · Bank ×" + bq : "";
                    })();
                  return e(
                    "button",
                    {
                      type: "button",
                      key: key,
                      className:
                        "MarketPanel-bagSlot" +
                        (bagStackKey === key ? " is-on" : ""),
                      // ItemInstance cooltip owns hover — keep tip in aria only.
                      "aria-label": tip,
                      onClick: (ev: any) => {
                        if (ev && typeof ev.preventDefault === "function") {
                          ev.preventDefault();
                        }
                        if (ev && typeof ev.stopPropagation === "function") {
                          ev.stopPropagation();
                        }
                        setBagStackKey(key);
                        setFocusKey(key);
                        const next = rewriteIsInFilter("item:" + b.name, {
                          facet,
                          nearOnly,
                          canAfford,
                          haveStock,
                        });
                        applyQuery(next);
                      },
                    },
                    e(ItemInstance, {
                      name: b.name,
                      skin: b.skin,
                      level: b.level,
                      q: b.q,
                      bankQ: bankQtyFor(bankQtyIndex, {
                        name: b.name,
                        level: b.level,
                        p: b.p,
                        data: b.data,
                      }),
                      p: b.p != null ? b.p : undefined,
                      data: b.data,
                      actual: {
                        name: b.name,
                        level: b.level,
                        q: b.q,
                        p: b.p,
                        ...(b.data ? { data: b.data } : {}),
                      },
                      size: 40,
                    }),
                  );
                }),
                ),
              )
            : e(
                "div",
                { className: "MarketPanel-youBagScroll" },
                e(
                  "div",
                  {
                    className: "MarketPanel-empty",
                    style: { padding: "16px" },
                  },
                  !observing
                    ? "Observe a character to see bag + stand."
                    : !bagSynced
                      ? e(
                          "div",
                          null,
                          e("strong", null, "Bag not synced yet"),
                          "Open Bag once, or ",
                          e(
                            "button",
                            {
                              type: "button",
                              className:
                                "MarketPanel-btn MarketPanel-btn--ghost",
                              style: { display: "inline", height: "auto" },
                              onClick: () => refreshObservedInventory(),
                            },
                            "resync",
                          ),
                          ".",
                        )
                      : "Bag is empty.",
                ),
              ),
          e(
            "div",
            { className: "MarketPanel-youActs" },
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--sell",
                disabled: !selectedBag || !gearEditable,
                title: "List selected bag stack on first empty trade slot",
                onClick: () => {
                  if (!selectedBag) return;
                  void listBagStackOnTrade({
                    stack: selectedBag,
                    observing,
                  });
                },
              },
              "List",
            ),
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--give",
                disabled: !selectedBag || !gearEditable,
                title: "Giveaway selected bag stack on first empty trade slot",
                onClick: () => {
                  if (!selectedBag) return;
                  void giveawayBagStackOnTrade({
                    stack: selectedBag,
                    observing,
                  });
                },
              },
              "Giveaway",
            ),
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--ghost",
                disabled: !selectedBag || !gearEditable,
                title:
                  "Offer selected bag stack for an item (trade offer) on first empty trade slot",
                onClick: (ev: any) => {
                  if (!selectedBag) return;
                  offerBagStackOnTrade({
                    stack: selectedBag,
                    observing,
                    clientX: ev.clientX || 80,
                    clientY: ev.clientY || 80,
                  });
                },
              },
              "Trade offer",
            ),
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--ghost",
                disabled: !selectedBag || !gearEditable,
                title:
                  "Deposit selected bag stack into the vault (smart_moves to bank if needed)",
                onClick: () => {
                  if (!selectedBag) return;
                  const fp: ItemFingerprint = {
                    slot: selectedBag.slot,
                    name: selectedBag.name,
                  };
                  if (selectedBag.level != null) fp.level = selectedBag.level;
                  if (selectedBag.q > 0) fp.q = selectedBag.q;
                  if (selectedBag.p != null && selectedBag.p !== "") {
                    fp.p = String(selectedBag.p);
                  }
                  bankStoreCommand(fp);
                },
              },
              "Deposit",
            ),
            e(
              "button",
              {
                type: "button",
                className: "MarketPanel-btn MarketPanel-btn--ghost",
                disabled: !gearEditable,
                onClick: (ev: any) => {
                  const names = observingTradeSlotNames();
                  const slots =
                    observing && observing.slots ? observing.slots : null;
                  let empty: string | null = null;
                  for (let i = 0; i < names.length; i++) {
                    if (tradeSlotIsEmpty(slots, names[i])) {
                      empty = names[i];
                      break;
                    }
                  }
                  if (!empty) {
                    window.alert("No empty trade slot for a buy order.");
                    return;
                  }
                  showTradeWishlistPicker(
                    empty,
                    ev.clientX || 40,
                    ev.clientY || 40,
                  );
                },
                style: { height: "auto", padding: "7px 8px" },
              },
              "Buy order",
            ),
          ),
        ),
        e(
          "div",
          { className: "MarketPanel-youStand" },
          (() => {
            const liveSlots =
              ownEntity && ownEntity.slots ? ownEntity.slots : null;
            const entityId =
              ownEntity && ownEntity.id != null ? String(ownEntity.id) : "";
            const slots =
              gearEditable && entityId && liveSlots
                ? mergeStandTradeSlotsForUi(entityId, liveSlots, standOpen) ||
                  liveSlots
                : liveSlots;
            const capacity = ownEntity
              ? merchantStandCapacity(ownEntity, slots || undefined)
              : 0;
            // One grid like the mockup: trade1…N (Pack = filled + one empty).
            const keys = ownEntity
              ? capacity > 0
                ? merchantStandSlotNames(slots, ownEntity, standCompact, false)
                : personalTradeSlotNames(slots, ownEntity, !!gearEditable)
              : [];
            let listed = 0;
            if (slots) {
              const sk = Object.keys(slots);
              for (let i = 0; i < sk.length; i++) {
                const k = sk[i];
                if (k.indexOf("trade") !== 0) continue;
                if (slots[k] && (slots[k] as any).name) listed += 1;
              }
            }
            const free =
              capacity > 0
                ? Math.max(0, capacity - listed)
                : Math.max(0, keys.length - listed);
            const space =
              capacity > 0
                ? free <= 0
                  ? listed + " listed"
                  : free + " free · " + listed + " listed"
                : listed
                  ? listed + " listed"
                  : "";
            // Pack + All share the same 4-col content-sized grid spacing.
            const pack = !!standCompact;
            const iconSize = 40;
            const packEntries = pack
              ? collapseMarketStandPackSlots(keys, slots)
              : keys.map((sn: string) => ({
                  slotName: sn,
                  slotNames: [sn],
                  slot: slots ? slots[sn] || null : null,
                }));
            return [
              e(
                "div",
                { key: "ph", className: "MarketPanel-ph" },
                "Stand ",
                e("em", null, space || (standOpen ? "open" : "closed")),
                e(
                  "span",
                  { className: "MarketPanel-phTools" },
                  e(
                    "span",
                    { className: "MarketPanel-seg" },
                    e(
                      "button",
                      {
                        type: "button",
                        className: standCompact ? "is-on" : "",
                        onClick: () => setStandCompact(true),
                      },
                      "Pack",
                    ),
                    e(
                      "button",
                      {
                        type: "button",
                        className: standCompact ? "" : "is-on",
                        onClick: () => setStandCompact(false),
                      },
                      "All",
                    ),
                  ),
                  e(
                    "button",
                    {
                      type: "button",
                      className: "MarketPanel-btn MarketPanel-btn--ghost",
                      disabled: !gearEditable,
                      onClick: () => {
                        if (standOpen) merchantCloseCommand();
                        else merchantOpenCommand();
                      },
                    },
                    standOpen ? "Close" : "Open",
                  ),
                ),
              ),
              e(
                "div",
                { key: "bar", className: "MarketPanel-standBar" },
                e(
                  "span",
                  { className: "st" + (standOpen ? "" : " off") },
                  standOpen ? "Open" : "Closed",
                ),
                e(
                  "span",
                  null,
                  (ownEntity && ownEntity.map
                    ? String(ownEntity.map)
                    : "—") +
                    (observing && observing.name
                      ? " · " + String(observing.name)
                      : "") +
                    (capacity ? " · " + capacity : ""),
                ),
              ),
              ownEntity && keys.length
                ? e(
                    "div",
                    {
                      key: "grid",
                      className:
                        "MarketPanel-standSlots" +
                        (pack ? " is-pack" : " is-all"),
                    },
                    packEntries.map((entry) => {
                      const slotItem = entry.slot;
                      const itemKey =
                        slotItem && slotItem.name
                          ? marketBagStackKey({
                              name: String(slotItem.name),
                              level:
                                typeof slotItem.level === "number"
                                  ? slotItem.level
                                  : undefined,
                              p:
                                slotItem.p != null && String(slotItem.p) !== ""
                                  ? String(slotItem.p)
                                  : null,
                              data:
                                typeof slotItem.data === "string" &&
                                slotItem.data.trim()
                                  ? slotItem.data.trim()
                                  : undefined,
                            })
                          : null;
                      return e(TradeSlotCell, {
                        key: entry.slotName,
                        entity: ownEntity,
                        observing,
                        slotName: entry.slotName,
                        slot: entry.slot,
                        gearEditable,
                        allSlots: slots || undefined,
                        iconSize,
                        fluid: true,
                        emptyQty:
                          pack && (!slotItem || !slotItem.name) && free > 0
                            ? free
                            : undefined,
                        selected:
                          !!focusKey &&
                          (focusKey === itemKey ||
                            entry.slotNames.indexOf(focusKey) >= 0),
                        onSlotClick: (ev: any) => {
                          if (ev && ev.shiftKey && slotItem && slotItem.name) {
                            openTradeItemInfo(
                              ownEntity,
                              entry.slotName,
                              slotItem,
                            );
                            return;
                          }
                          if (!slotItem || !slotItem.name || !itemKey) return;
                          setFocusKey(itemKey);
                          const next = rewriteIsInFilter(
                            "item:" + String(slotItem.name),
                            {
                              facet,
                              nearOnly,
                              canAfford,
                              haveStock,
                            },
                          );
                          applyQuery(next);
                        },
                      });
                    }),
                  )
                : e(
                    "div",
                    {
                      key: "empty",
                      className: "MarketPanel-focusColEmpty",
                    },
                    ownEntity
                      ? "No stand slots — open stand or list on trade1–4."
                      : "No stand while not observing.",
                  ),
            ];
          })(),
        ),
      ),
      e(
        "div",
        {
          className: "MarketPanel-col",
          "data-ecu-tour": "market-grid",
        },
        e(
          "div",
          {
            className:
              "MarketPanel-ph" + (phoneUi ? " MarketPanel-ph--phone" : ""),
          },
          phoneUi
            ? e("em", null, groups.length + " · " + rows.length)
            : e(
                React.Fragment,
                null,
                "Market ",
                e(
                  "em",
                  null,
                  groups.length + " items · " + rows.length + " listings",
                ),
              ),
          e(
            "span",
            { className: "MarketPanel-phTools" },
            e(
              "label",
              { className: "MarketPanel-sort" },
              phoneUi ? null : e("span", null, "Sort"),
              e(
                "select",
                {
                  value: groupSort,
                  onChange: (ev: any) => {
                    setGroupSort(String(ev.target.value) as MarketGroupSort);
                  },
                  title: "Sort market cards",
                  "aria-label": "Sort market cards",
                },
                MARKET_GROUP_SORT_OPTIONS.map((opt) =>
                  e(
                    "option",
                    { key: opt.id, value: opt.id },
                    opt.label,
                  ),
                ),
              ),
            ),
          ),
        ),
        marketBody,
      ),
      e(
        "div",
        {
          className: "MarketPanel-col",
          "data-ecu-tour": "market-focus",
          "data-ecu-has-focus": focusGroup ? "1" : "0",
        },
        focusPane,
      ),
    ),
    phoneUi
      ? e(
          "div",
          { className: "MarketPanel-phoneFoot" },
          e(
            "div",
            {
              className: "MarketPanel-seg MarketPanel-phoneFacets",
              role: "group",
              "aria-label": "Market Buy / Sell",
            },
            MARKET_FACET_PAGES_PHONE.map((p) =>
              e(
                "button",
                {
                  type: "button",
                  key: p.key,
                  className: facet === p.key ? "is-on" : "",
                  onClick: () =>
                    applyToggleSync({
                      facet: p.key,
                      nearOnly,
                      canAfford,
                      haveStock,
                    }),
                },
                p.label,
              ),
            ),
          ),
          props.onRequestClose
            ? e(
                "button",
                {
                  type: "button",
                  className: "MarketPanel-phoneDone",
                  onClick: () =>
                    props.onRequestClose && props.onRequestClose(),
                },
                "Done",
              )
            : null,
        )
      : null,
  );
}
