import {
  mergeLayout,
  PANEL_IDS,
  type PanelId,
  type PanelLayoutMap,
  type PanelPos,
} from "./layout";
import { COMBAT_CHANNELS, type CombatChannel } from "../meters/combatChannels";
import {
  defaultMeterInstances,
  meterClosedIdList,
  migrateLegacyMeterLayout,
  normalizeMeterClosedInstances,
  normalizeMeterInstances,
} from "../meters/meterPresets";
import type { MeterBookmark, MeterInstance } from "../meters/meterTypes";
import {
  VIEWPORT_PROFILES,
  detectViewportProfile,
  type ViewportProfile,
} from "./viewport";
import { normalizePartyBuffMode, type PartyBuffMode } from "./partyBuffMode";
import {
  normalizePartyRosterShow,
  type PartyRosterShow,
} from "./partyRosterShow";
import type { PartyFocus, PartyScope } from "./settingsFocus";
import { latestChangelogId } from "./changelog";
import {
  defaultPhoneHomeScreens,
  normalizePhoneHomeScreens,
  type PhoneHomeScreen,
} from "./phoneHomePages";
import {
  clampMinimapZoom,
  MINIMAP_ZOOM_DEFAULT,
  MINIMAP_BG_DEFAULT,
  normalizeMinimapBgMode,
  type MinimapBgMode,
} from "./minimapPrefs";
import {
  COMBAT_TEXT_PREFS_CURRENT,
  normalizeCombatTextPrefs,
  type CombatTextPrefs,
} from "./combatTextSettings";
import {
  normalizeThemeFont,
  normalizeThemeId,
  type TThemeId,
} from "../themes/const/theme";
import { clampWorldFov } from "./worldFov";
import { clampWorldZoom } from "./worldZoom";
import {
  legacyShowBigIconHidden,
  normalizeAbilityTimelineOrient,
  type AbilityTimelinePrefs,
} from "../instance/abilityTimelinePrefs";
import {
  normalizeBagSortPrefs,
  type BagSortPrefs,
} from "./bagSortPrefs";
import {
  normalizeEmoteFxPrefs,
  type EmoteFxPrefs,
} from "./emoteFxPrefs";
import { applyAbilityTimelineOrientFrame } from "./abilityTimelineFrame";
import { LAYOUT_FRAME_REV } from "./layoutFrameMigrations";
import {
  normalizeHudDensity,
  type HudDensity,
} from "./perfPrefs";
import {
  GAME_FPS_CAP_OFF,
  normalizeGameFpsCap,
  type GameFpsCap,
} from "./gameFpsCap";
import {
  normalizeGameRenderScale,
  type GameRenderScale,
} from "./gameRenderScale";
import {
  mergePanelVisible,
  type PanelVisibleMap,
  DEFAULT_PANEL_VISIBLE,
} from "./panelCatalog";

export type { GameFpsCap } from "./gameFpsCap";
export type { GameRenderScale } from "./gameRenderScale";

export {
  CLOSABLE_PANEL_IDS,
  mergePanelVisible,
  isPanelVisible,
  type ClosablePanelId,
  type PanelVisibleMap,
} from "./panelCatalog";

export {
  resolvePartyFocus,
  effectivePartyFocus,
  effectiveKillScope,
  effectiveThreatScope,
  partyFocusLabel,
  partyFocusChoiceLabel,
  partyFocusMenuOptions,
  killScopeLabel,
  type PartyFocus,
  type PartyScope,
  type PartyFocusOption,
  type ResolvedPartyFocus,
} from "./settingsFocus";

const KEY = "al-comm-ui-settings-v1";
const PANEL_IDS_SET = new Set<string>(PANEL_IDS);

export type { ViewportProfile };
export type { PartyBuffMode, PartyRosterShow };
export type LayoutProfileMode = "auto" | ViewportProfile;
export type PanelLayoutsByProfile = Partial<
  Record<ViewportProfile, PanelLayoutMap>
>;

/** Single content mode for the combat panel (tabs, not stacked). */
export type CombatViewMode = "table" | "bars" | "graph";

/** Named observer COMMAND presets (`o:command` / remote code_eval). */
export type CommandSnippet = {
  id: string;
  name: string;
  code: string;
  /** Optional folder/group label for filtering long lists. */
  folder?: string;
  /** Pinned snippets float to the top of the side tree. */
  pinned?: boolean;
};

/** Per-panel overlay opacity (0.25–1). Unset → 1. */
export type PanelOpacityMap = Partial<Record<PanelId, number>>;

export type FarmGlanceGrow = "right" | "down" | "left" | "up";

export type UnitFrameKind = "player" | "target" | "players" | "enemies" | "bosses";
export type UnitFramePortraits = Record<UnitFrameKind, boolean>;

export const DEFAULT_UNIT_FRAME_PORTRAITS: UnitFramePortraits = {
  player: true,
  target: true,
  players: false,
  enemies: false,
  bosses: false,
};

export function normalizeUnitFramePortraits(raw: unknown): UnitFramePortraits {
  const d = DEFAULT_UNIT_FRAME_PORTRAITS;
  if (!raw || typeof raw !== "object") return { ...d };
  const o = raw as Record<string, unknown>;
  return {
    player: typeof o.player === "boolean" ? o.player : d.player,
    target: typeof o.target === "boolean" ? o.target : d.target,
    players: typeof o.players === "boolean" ? o.players : d.players,
    enemies: typeof o.enemies === "boolean" ? o.enemies : d.enemies,
    bosses: typeof o.bosses === "boolean" ? o.bosses : d.bosses,
  };
}

export type CommUiSettings = {
  /** Look of the bars, character strip, and combat text (src/themes). */
  theme: TThemeId;
  /** Font installed on this device for non-ECU themes; empty = game font. */
  themeFont: string;
  /** Show character/monster portraits on each unit frame (base setting across all themes). */
  unitFramePortraits: UnitFramePortraits;
  partyScope: PartyScope;
  killScope: PartyScope;
  /** Farm glance chip grid grow direction. */
  farmGlanceGrow: FarmGlanceGrow;
  /** Farm glance columns (1–4). */
  farmGlanceCols: number;
  /** Farm glance rows (0 = unlimited). */
  farmGlanceRows: number;
  /**
   * Farm gold and loot. Off by default: the server sends them only to a new
   * connection, so this opens a short extra one per fighter.
   */
  farmPurseSampling: boolean;
  /** Seconds between two reads of the same fighter. */
  farmPurseIntervalSec: number;
  /**
   * Threat meter rows: watched = subject's in-game party; visible = everyone
   * with aggro in vision. `"all"` is treated as visible (no session history).
   */
  threatScope: PartyScope;
  /** @deprecated use panelVisible */
  combatVisible?: boolean;
  /** @deprecated combat panel replaced by meterInstances */
  combatView: CombatViewMode;
  /** @deprecated migrated into combatView */
  combatViews?: { table?: boolean; bars?: boolean; graph?: boolean };
  /** Persisted CombatChannel ids (union kept across load/save). */
  combatChannels: CombatChannel[];
  barChannel: CombatChannel;
  /** watched | all | party key — default for new meter instances */
  partyFocus: PartyFocus;
  /** @deprecated use partyFocus */
  graphPartyKey?: string | null;
  /**
   * @deprecated Prefer panelLayoutsByProfile[active]. Kept in sync with the
   * active/auto profile for older readers.
   */
  panelLayout: PanelLayoutMap;
  /** Per-viewport layout maps (desktop / tablet / phone). */
  panelLayoutsByProfile: PanelLayoutsByProfile;
  /** auto = detect from window size; otherwise force a profile's layout. */
  layoutProfileMode: LayoutProfileMode;
  /** Per-panel show/hide; unset keys use defaults */
  panelVisible: PanelVisibleMap;
  /** Saved COMMAND code snippets */
  commandSnippets: CommandSnippet[];
  /** Last draft in the Command textarea */
  commandDraft: string;
  /** Last snippet id successfully Run from Command (for Re-run). */
  commandLastRunId: string | null;
  /** Persisted mail composer draft (JSON ComposeDraft). */
  mailDraft?: string;
  /** Last compose To chips (sticky). */
  mailLastTo?: string[];
  /** Last list filter pill. */
  mailPill?: string;
  /** Stack near-duplicate mails in the list (default on). */
  mailCollapseRepeats?: boolean;
  /** Mail left pane: message list vs bank-style item inventory. */
  mailBrowseMode?: "messages" | "items";
  /** Items mode grouping: all stacks vs per-recipient (cap unit). */
  mailItemsGroup?: "all" | "recipient";
  /**
   * Compact Combat: show DPS + HPS only (table/bars/graph channels clamped).
   * Persisted; toggled from the Combat panel header.
   * @deprecated
   */
  combatCompact: boolean;
  /**
   * Remember whether the bag was open across reloads.
   * Restored after inventory patch installs.
   */
  bagOpenPreferred: boolean;
  /** Per-panel overlay opacity (layout + play). */
  panelOpacity: PanelOpacityMap;
  /**
   * Party roster buff density:
   * all | auto | observed | compact | shared | off
   */
  partyBuffMode: PartyBuffMode;
  /** Party roster membership: all in vision, or your party only. */
  partyRosterShow: PartyRosterShow;
  /** Skada-style meter windows (pos + query + presentation). */
  meterInstances: MeterInstance[];
  /**
   * When true (default), windows stay put unless Alt is held or the
   * window is unlocked. Layout edit still moves everything.
   * Legacy key: metersLocked.
   */
  windowsLocked: boolean;
  /**
   * @deprecated Prefer windowsLocked — kept in sync for older readers.
   */
  metersLocked: boolean;
  /** Details “Always show me” default for ranked meters. */
  meterAlwaysShowSelf: boolean;
  /** When false, edge-snap grouping is disabled (existing groups kept). */
  meterWindowGrouping: boolean;
  /** Saved Display×Scope×Segment bookmarks. */
  meterBookmarks: MeterBookmark[];
  /** Last Reportar outputs (Details recent reports). */
  meterRecentReports: Array<{ id: string; label: string; text: string }>;
  /** Mass-hide all meter frames (Details show/hide toggle). */
  metersHidden: boolean;
  /** Details-style appearance & behavior defaults. */
  meterAppearance?: Partial<
    import("../meters/meterAppearance").MeterAppearanceSettings
  >;
  /** Closed meter instances — reopen from gear menu. */
  meterClosedInstances?: MeterInstance[];
  /** First-run Comm UI setup wizard completed. */
  setupWizardDone?: boolean;
  /**
   * Last changelog entry id the user dismissed (What's New).
   * Independent of setupWizardDone — upgrades can resurface What's New.
   */
  changelogSeenId?: string | null;
  /**
   * Last Adventure.land `last_deploy` stamp shown via Comm update notes.
   * Welcome auto-opens only when the page deploy differs.
   */
  serverUpdateNotesSeenDeploy?: string | null;
  /** Per-tour completion flags (spotlight tours). */
  toursCompleted?: Record<string, boolean>;
  /** Stable window numbers (Details meu_id) for HUD + meters. */
  windowNumberById?: Record<string, number>;
  /** Next free window number to allocate. */
  nextWindowNumber?: number;
  /** World half-span (shorter canvas axis), clamped — sticky after snaps / wheel. */
  minimapZoom?: number;
  /**
   * PIXI sprite `scale` on /hub (cookie). Separate from camera FOV.
   * Also mirrored to the stock `scale` cookie for full reloads.
   */
  worldZoom?: number;
  /**
   * Camera FOV multiplier (logical canvas / window). 1 = stock;
   * higher = see more map without changing sprite `scale`.
   */
  worldFov?: number;
  /** Minimap shell + canvas grid opacity preset. */
  minimapBg: MinimapBgMode;
  /** Ability timeline geometry + chrome (legacy orient/display scalars migrate in). */
  abilityTimeline?: Partial<AbilityTimelinePrefs>;
  /** Bag sort button rules (Settings → Bag). */
  bagSort?: Partial<BagSortPrefs>;
  /**
   * Viewer-side cosmetic emote mute (Settings → Drawings → Emotes).
   * Does not stop casting — only local FX/sound.
   */
  emoteFx?: EmoteFxPrefs;
  /** Market item group keys (name\\0level\\0title) marked favorite. */
  marketFavoriteKeys: string[];
  /** One-shot frame migrations; bump LAYOUT_FRAME_REV when adding migrators. */
  layoutRev?: number;
  /**
   * HUD density: auto = lite on phone; full = every default window;
   * lite = fewer closable panels (desktop or phone).
   */
  hudDensity: HudDensity;
  /**
   * When false, skip the PIXI world overlay loop (drawings / vision fog).
   * Meter/socket trackers keep running.
   */
  worldOverlayEnabled: boolean;
  /**
   * Modern scrolling combat text (Prism SCT juice on stock `d_text`).
   * Off restores Adventure Land's stock floaters.
   */
  combatTextEnabled: boolean;
  /** NameplateSCT-shaped SCT knobs (size/α/off-target/small hits/merge). */
  combatText: CombatTextPrefs;
  /**
   * Fixed stock `draw()` FPS while focused (0 = off). Experimental.
   */
  gameFpsCap: GameFpsCap;
  /** Cap at 60 while document.hidden. Independent of the fixed cap. */
  gameFpsCapWhenHidden: boolean;
  /** Cap at 60 while the window is blurred. Independent of the fixed cap. */
  gameFpsCapWhenBlurred: boolean;
  /** Pause stock draws when the map canvas is off-screen. */
  gameFpsPauseWhenCovered: boolean;
  /**
   * PIXI renderer.resolution multiplier (1 = stock). Experimental GPU saver.
   */
  gameRenderScale: GameRenderScale;
  /**
   * When false, ignore mouse-wheel / trackpad scroll for camera FOV zoom.
   * Pinch and Map out·in still work. Default on.
   */
  worldWheelZoomEnabled: boolean;
  /**
   * Phone camera joystick side. Default right for one-handed right-thumb pan.
   */
  cameraJoystickSide: "left" | "right";
  /**
   * Explicit show/hide for lite-default-off panels while lite HUD is active.
   * Does not rewrite desktop panelVisible defaults.
   */
  phoneHudVisible?: PanelVisibleMap;
  /** Phone combat-home screens (widgets per swipe page). */
  phoneHomeScreens?: PhoneHomeScreen[];
};

export function normalizeCameraJoystickSide(
  raw: unknown,
): "left" | "right" {
  if (raw === "right") return "right";
  if (raw === "left") return "left";
  return "left";
}

const DEFAULT_COMMAND_SNIPPETS: CommandSnippet[] = [
  { id: "loot", name: "Loot", code: "loot()" },
  { id: "town", name: "Town", code: "use_skill('town')" },
  { id: "stop", name: "Stop move", code: "stop('move')" },
  {
    id: "say-hi",
    name: "Say hi",
    code: "say('hi')",
  },
];

function normalizeFarmGlanceGrow(raw: unknown): FarmGlanceGrow {
  if (raw === "down" || raw === "left" || raw === "up" || raw === "right") {
    return raw;
  }
  return "right";
}

function normalizeFarmGlanceCols(raw: unknown): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return 2;
  return Math.max(1, Math.min(4, Math.floor(n)));
}

export const FARM_PURSE_INTERVALS_SEC = [20, 60, 120, 300, 600];

function normalizeFarmPurseInterval(raw: unknown): number {
  return FARM_PURSE_INTERVALS_SEC.indexOf(raw as number) >= 0 ? (raw as number) : 60;
}

function normalizeFarmGlanceRows(raw: unknown): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return 2;
  return Math.max(0, Math.min(8, Math.floor(n)));
}

const DEFAULTS: CommUiSettings = {
  theme: "ecu",
  themeFont: "",
  unitFramePortraits: { ...DEFAULT_UNIT_FRAME_PORTRAITS },
  partyScope: "watched",
  killScope: "watched",
  farmGlanceGrow: "right",
  farmGlanceCols: 2,
  farmGlanceRows: 2,
  farmPurseSampling: false,
  farmPurseIntervalSec: 60,
  threatScope: "visible",
  combatView: "table",
  combatChannels: ["dps", "base", "blast", "burn", "hps"],
  barChannel: "dps",
  partyFocus: "watched",
  panelLayout: {},
  panelLayoutsByProfile: {},
  layoutProfileMode: "auto",
  panelVisible: { ...DEFAULT_PANEL_VISIBLE },
  commandSnippets: DEFAULT_COMMAND_SNIPPETS.slice(),
  commandDraft: "",
  commandLastRunId: null,
  combatCompact: false,
  bagOpenPreferred: false,
  panelOpacity: {},
  partyBuffMode: "auto",
  partyRosterShow: "all",
  meterInstances: defaultMeterInstances(),
  windowsLocked: true,
  metersLocked: true,
  meterAlwaysShowSelf: true,
  meterWindowGrouping: true,
  meterBookmarks: [],
  meterRecentReports: [],
  metersHidden: false,
  meterClosedInstances: [],
  setupWizardDone: false,
  hudDensity: "auto",
  worldOverlayEnabled: true,
  combatTextEnabled: true,
  combatText: { ...COMBAT_TEXT_PREFS_CURRENT },
  gameFpsCap: GAME_FPS_CAP_OFF,
  gameFpsCapWhenHidden: false,
  gameFpsCapWhenBlurred: false,
  gameFpsPauseWhenCovered: false,
  gameRenderScale: 1,
  worldWheelZoomEnabled: true,
  cameraJoystickSide: "left",
  phoneHudVisible: {},
  phoneHomeScreens: defaultPhoneHomeScreens(),
  changelogSeenId: null,
  serverUpdateNotesSeenDeploy: null,
  toursCompleted: {},
  windowNumberById: {},
  nextWindowNumber: 1,
  minimapZoom: MINIMAP_ZOOM_DEFAULT,
  minimapBg: MINIMAP_BG_DEFAULT,
  layoutRev: LAYOUT_FRAME_REV,
  marketFavoriteKeys: [],
  emoteFx: {
    mode: "on",
    byId: {},
  },
};

export function resolveLayoutProfile(
  mode: LayoutProfileMode | undefined,
  detected?: ViewportProfile,
): ViewportProfile {
  if (mode && mode !== "auto") return mode;
  return detected || detectViewportProfile();
}

export function mergeLayoutsByProfile(
  partial?: PanelLayoutsByProfile | null,
  legacyFlat?: PanelLayoutMap | null,
  opts?: { migrateFrames?: boolean },
): PanelLayoutsByProfile {
  const out: PanelLayoutsByProfile = {};
  if (partial && typeof partial === "object") {
    for (let i = 0; i < VIEWPORT_PROFILES.length; i++) {
      const profile = VIEWPORT_PROFILES[i];
      const chunk = partial[profile];
      if (chunk && typeof chunk === "object") {
        out[profile] = mergeLayout(chunk, profile, opts);
      }
    }
  }
  // Migrate pre-profile flat layout into desktop (and only desktop).
  if (
    legacyFlat &&
    typeof legacyFlat === "object" &&
    Object.keys(legacyFlat).length &&
    !out.desktop
  ) {
    out.desktop = mergeLayout(legacyFlat, "desktop", opts);
  }
  return out;
}

/** Resolved positions for the active viewport profile. */
export function layoutForProfile(
  settings: CommUiSettings,
  profile?: ViewportProfile,
): Record<PanelId, PanelPos> {
  const resolved =
    profile ||
    resolveLayoutProfile(settings.layoutProfileMode, detectViewportProfile());
  const stored = settings.panelLayoutsByProfile?.[resolved];
  let merged: Record<PanelId, PanelPos>;
  if (stored && Object.keys(stored).length) {
    merged = mergeLayout(stored, resolved);
  } else if (resolved === "desktop" && settings.panelLayout) {
    merged = mergeLayout(settings.panelLayout, "desktop");
  } else {
    merged = mergeLayout(null, resolved);
  }
  return merged;
}

function clampOpacity(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.max(0.25, Math.min(1, n));
}

const CHANNEL_SET = new Set<string>(COMBAT_CHANNELS);

function isCombatChannel(v: unknown): v is CombatChannel {
  return typeof v === "string" && CHANNEL_SET.has(v);
}

function normalizeChannels(raw: unknown): CombatChannel[] {
  if (!Array.isArray(raw)) return DEFAULTS.combatChannels.slice();
  const out: CombatChannel[] = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (isCombatChannel(v) && out.indexOf(v) < 0) out.push(v);
  }
  return out.length ? out : DEFAULTS.combatChannels.slice();
}

function normalizeBarChannel(raw: unknown): CombatChannel {
  return isCombatChannel(raw) ? raw : DEFAULTS.barChannel;
}

function normalizeMeterBookmarks(raw: unknown): MeterBookmark[] {
  if (!Array.isArray(raw)) return [];
  const out: MeterBookmark[] = [];
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    if (!row || typeof row !== "object") continue;
    if (typeof row.id !== "string" || !row.id) continue;
    if (typeof row.label !== "string") continue;
    if (
      !row.query ||
      typeof row.query !== "object" ||
      typeof row.query.kind !== "string"
    ) {
      continue;
    }
    out.push({
      id: row.id,
      label: row.label,
      query: { ...row.query },
      presentation: row.presentation,
      partyFocus: row.partyFocus,
      selectedset: row.selectedset,
    });
  }
  return out;
}

/** Deduped market group keys (name\\0level\\0title). Cap keeps settings small. */
function normalizeMarketFavoriteKeys(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen: Record<string, boolean> = Object.create(null);
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const key = raw[i];
    if (typeof key !== "string" || !key || seen[key]) continue;
    seen[key] = true;
    out.push(key);
    if (out.length >= 200) break;
  }
  return out;
}

export function mergePanelOpacity(
  partial?: PanelOpacityMap | null,
): PanelOpacityMap {
  const out: PanelOpacityMap = {};
  if (!partial || typeof partial !== "object") return out;
  const raw = partial as Record<string, unknown>;
  // Legacy shared infoDialog opacity → both new panels.
  if (typeof raw.infoDialog === "number") {
    if (typeof raw.buffInfo !== "number")
      out.buffInfo = clampOpacity(raw.infoDialog);
    if (typeof raw.itemInfo !== "number")
      out.itemInfo = clampOpacity(raw.infoDialog);
  }
  const keys = Object.keys(partial) as string[];
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    if (id === "infoDialog") continue;
    const v = raw[id];
    if (typeof v === "number" && PANEL_IDS_SET.has(id)) {
      out[id as PanelId] = clampOpacity(v);
    }
  }
  return out;
}

export function panelOpacityOf(settings: CommUiSettings, id: PanelId): number {
  const v = settings.panelOpacity?.[id];
  return typeof v === "number" ? clampOpacity(v) : 1;
}

function normalizeSnippets(raw: any): CommandSnippet[] {
  if (!Array.isArray(raw)) return DEFAULT_COMMAND_SNIPPETS.slice();
  const out: CommandSnippet[] = [];
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    if (!row || typeof row !== "object") continue;
    const name = String(row.name || "").trim();
    const code = String(row.code || "");
    if (!name && !code.trim()) continue;
    const id =
      typeof row.id === "string" && row.id ? row.id : `snip-${i}-${Date.now()}`;
    const folderRaw = typeof row.folder === "string" ? row.folder.trim() : "";
    const snip: CommandSnippet = {
      id,
      name: name || `Snippet ${out.length + 1}`,
      code,
    };
    if (folderRaw) snip.folder = folderRaw;
    if (row.pinned === true) snip.pinned = true;
    out.push(snip);
  }
  return ensureStockCommandSnippets(out);
}

/** Seed stock snippets (e.g. Town) onto older saved lists that lack them. */
function ensureStockCommandSnippets(list: CommandSnippet[]): CommandSnippet[] {
  const hasTown = list.some(
    (s) =>
      s.id === "town" ||
      /use_skill\s*\(\s*['"]town['"]\s*\)/.test(s.code),
  );
  if (hasTown) return list;
  const next = list.slice();
  next.splice(1, 0, {
    id: "town",
    name: "Town",
    code: "use_skill('town')",
  });
  return next;
}

function normalizeLayoutProfileMode(raw: unknown): LayoutProfileMode {
  if (
    raw === "desktop" ||
    raw === "tablet" ||
    raw === "phone" ||
    raw === "auto"
  ) {
    return raw;
  }
  return "auto";
}

function migrate(parsed: any): CommUiSettings {
  const staleFrames = parsed.layoutRev !== LAYOUT_FRAME_REV;
  const panelLayoutsByProfile = mergeLayoutsByProfile(
    parsed.panelLayoutsByProfile,
    parsed.panelLayout,
    { migrateFrames: staleFrames },
  );
  if (staleFrames) {
    const orient = normalizeAbilityTimelineOrient(
      parsed.abilityTimeline?.orient ?? parsed.abilityTimelineOrient,
    );
    const keys = Object.keys(panelLayoutsByProfile) as ViewportProfile[];
    for (let i = 0; i < keys.length; i++) {
      const profile = keys[i];
      const layout = panelLayoutsByProfile[profile];
      if (layout) {
        panelLayoutsByProfile[profile] = applyAbilityTimelineOrientFrame(
          layout,
          orient,
        );
      }
    }
  }
  const layoutProfileMode = normalizeLayoutProfileMode(
    parsed.layoutProfileMode,
  );
  const activeProfile = resolveLayoutProfile(layoutProfileMode);
  const panelLayout = layoutForProfile(
    {
      ...DEFAULTS,
      panelLayout: parsed.panelLayout || {},
      panelLayoutsByProfile,
      layoutProfileMode,
      abilityTimeline:
        parsed.abilityTimeline ||
        (parsed.abilityTimelineOrient != null
          ? { orient: parsed.abilityTimelineOrient }
          : undefined),
    },
    activeProfile,
  );

  const next: CommUiSettings = {
    ...DEFAULTS,
    ...parsed,
    theme: normalizeThemeId(parsed.theme),
    themeFont: normalizeThemeFont(parsed.themeFont),
    unitFramePortraits: normalizeUnitFramePortraits(parsed.unitFramePortraits),
    farmGlanceGrow: normalizeFarmGlanceGrow(parsed.farmGlanceGrow),
    farmGlanceCols: normalizeFarmGlanceCols(parsed.farmGlanceCols),
    farmGlanceRows: normalizeFarmGlanceRows(parsed.farmGlanceRows),
    farmPurseSampling: parsed.farmPurseSampling === true,
    farmPurseIntervalSec: normalizeFarmPurseInterval(parsed.farmPurseIntervalSec),
    combatChannels: normalizeChannels(parsed.combatChannels),
    barChannel: normalizeBarChannel(parsed.barChannel),
    panelLayout,
    panelLayoutsByProfile,
    layoutProfileMode,
    layoutRev: LAYOUT_FRAME_REV,
    panelVisible: mergePanelVisible(parsed.panelVisible, parsed.combatVisible),
    commandSnippets: normalizeSnippets(parsed.commandSnippets),
    commandDraft:
      typeof parsed.commandDraft === "string" ? parsed.commandDraft : "",
    commandLastRunId:
      typeof parsed.commandLastRunId === "string" && parsed.commandLastRunId
        ? parsed.commandLastRunId
        : null,
    mailDraft: typeof parsed.mailDraft === "string" ? parsed.mailDraft : "",
    mailLastTo: Array.isArray(parsed.mailLastTo)
      ? parsed.mailLastTo.map(String).filter(Boolean).slice(0, 8)
      : [],
    mailPill: typeof parsed.mailPill === "string" ? parsed.mailPill : "all",
    mailCollapseRepeats:
      typeof parsed.mailCollapseRepeats === "boolean"
        ? parsed.mailCollapseRepeats
        : true,
    mailBrowseMode:
      parsed.mailBrowseMode === "items" ? "items" : "messages",
    mailItemsGroup:
      parsed.mailItemsGroup === "recipient" ? "recipient" : "all",
    combatCompact: !!parsed.combatCompact,
    bagOpenPreferred: !!parsed.bagOpenPreferred,
    panelOpacity: mergePanelOpacity(parsed.panelOpacity),
    partyBuffMode: normalizePartyBuffMode(parsed.partyBuffMode),
    partyRosterShow: normalizePartyRosterShow(parsed.partyRosterShow),
    meterInstances: migrateLegacyMeterLayout(
      normalizeMeterInstances(parsed.meterInstances, {
        closedIds: meterClosedIdList(parsed.meterClosedInstances),
      }),
      parsed.panelLayout || panelLayout,
    ),
    meterClosedInstances: normalizeMeterClosedInstances(
      parsed.meterClosedInstances,
    ),
    metersLocked: parsed.metersLocked !== false,
    windowsLocked:
      typeof parsed.windowsLocked === "boolean"
        ? parsed.windowsLocked
        : parsed.metersLocked !== false,
    meterAlwaysShowSelf: parsed.meterAlwaysShowSelf !== false,
    meterWindowGrouping: parsed.meterWindowGrouping !== false,
    meterBookmarks: normalizeMeterBookmarks(parsed.meterBookmarks),
    marketFavoriteKeys: normalizeMarketFavoriteKeys(parsed.marketFavoriteKeys),
    meterRecentReports: Array.isArray(parsed.meterRecentReports)
      ? parsed.meterRecentReports
          .filter(
            (r: any) =>
              r &&
              typeof r.id === "string" &&
              typeof r.label === "string" &&
              typeof r.text === "string",
          )
          .slice(0, 10)
      : [],
    metersHidden: !!parsed.metersHidden,
    hudDensity: normalizeHudDensity(parsed.hudDensity),
    worldOverlayEnabled: parsed.worldOverlayEnabled !== false,
    combatTextEnabled: parsed.combatTextEnabled !== false,
    combatText: normalizeCombatTextPrefs(parsed.combatText),
    gameFpsCap: normalizeGameFpsCap(parsed.gameFpsCap),
    gameFpsCapWhenHidden: !!parsed.gameFpsCapWhenHidden,
    gameFpsCapWhenBlurred: !!parsed.gameFpsCapWhenBlurred,
    gameFpsPauseWhenCovered: !!parsed.gameFpsPauseWhenCovered,
    gameRenderScale: normalizeGameRenderScale(parsed.gameRenderScale),
    worldWheelZoomEnabled: parsed.worldWheelZoomEnabled !== false,
    cameraJoystickSide: normalizeCameraJoystickSide(
      parsed.cameraJoystickSide,
    ),
    phoneHudVisible:
      parsed.phoneHudVisible && typeof parsed.phoneHudVisible === "object"
        ? (parsed.phoneHudVisible as PanelVisibleMap)
        : {},
    phoneHomeScreens: normalizePhoneHomeScreens(parsed.phoneHomeScreens),
    setupWizardDone:
      !!parsed.setupWizardDone ||
      !!(parsed.meterAppearance && parsed.meterAppearance.setupWizardDone),
    changelogSeenId:
      typeof parsed.changelogSeenId === "string"
        ? parsed.changelogSeenId
        : null,
    serverUpdateNotesSeenDeploy:
      typeof parsed.serverUpdateNotesSeenDeploy === "string"
        ? parsed.serverUpdateNotesSeenDeploy
        : null,
    toursCompleted:
      parsed.toursCompleted && typeof parsed.toursCompleted === "object"
        ? (parsed.toursCompleted as Record<string, boolean>)
        : {},
    windowNumberById:
      parsed.windowNumberById && typeof parsed.windowNumberById === "object"
        ? (parsed.windowNumberById as Record<string, number>)
        : {},
    nextWindowNumber:
      typeof parsed.nextWindowNumber === "number" && parsed.nextWindowNumber > 0
        ? Math.floor(parsed.nextWindowNumber)
        : 1,
    minimapZoom: clampMinimapZoom(
      typeof parsed.minimapZoom === "number"
        ? parsed.minimapZoom
        : MINIMAP_ZOOM_DEFAULT,
    ),
    worldZoom:
      typeof parsed.worldZoom === "number"
        ? clampWorldZoom(parsed.worldZoom)
        : undefined,
    worldFov:
      typeof parsed.worldFov === "number"
        ? clampWorldFov(parsed.worldFov)
        : undefined,
    minimapBg: normalizeMinimapBgMode(parsed.minimapBg),
    bagSort: normalizeBagSortPrefs(parsed.bagSort),
    emoteFx: normalizeEmoteFxPrefs(parsed.emoteFx),
  };

  // Legacy: finished/skipped intro before changelog tracking — treat current
  // as already seen so they only get What's New on the next ship.
  if (next.setupWizardDone && typeof parsed.changelogSeenId !== "string") {
    next.changelogSeenId = latestChangelogId();
  }

  if (!parsed.combatView && parsed.combatViews) {
    if (parsed.combatViews.table) next.combatView = "table";
    else if (parsed.combatViews.bars) next.combatView = "bars";
    else if (parsed.combatViews.graph) next.combatView = "graph";
  }

  if (!parsed.partyFocus) {
    if (parsed.partyScope === "all" && parsed.graphPartyKey) {
      next.partyFocus = parsed.graphPartyKey;
    } else if (parsed.partyScope === "all") {
      next.partyFocus = "all";
    } else {
      next.partyFocus = "watched";
    }
  }

  // Drop deprecated flag once migrated into panelVisible
  delete next.combatVisible;
  if (
    next.abilityTimeline == null &&
    (parsed.abilityTimelineOrient != null ||
      parsed.abilityTimelineDisplay != null)
  ) {
    next.abilityTimeline = {
      orient: parsed.abilityTimelineOrient,
    };
  }
  delete (next as { abilityTimelineOrient?: unknown }).abilityTimelineOrient;
  delete (next as { abilityTimelineDisplay?: unknown }).abilityTimelineDisplay;

  const rawVisible =
    parsed.panelVisible && typeof parsed.panelVisible === "object"
      ? (parsed.panelVisible as Record<string, unknown>)
      : {};
  if (
    legacyShowBigIconHidden(parsed.abilityTimeline) &&
    typeof rawVisible.abilityTimelineBigIcon !== "boolean"
  ) {
    next.panelVisible = {
      ...next.panelVisible,
      abilityTimelineBigIcon: false,
    };
  }

  if (next.threatScope !== "watched" && next.threatScope !== "visible") {
    next.threatScope = "visible";
  }

  return next;
}

function freshDefaults(): CommUiSettings {
  return {
    ...DEFAULTS,
    combatChannels: DEFAULTS.combatChannels.slice(),
    panelLayout: mergeLayout(null, "desktop"),
    panelLayoutsByProfile: {},
    layoutProfileMode: "auto",
    panelVisible: mergePanelVisible(null),
    commandSnippets: DEFAULT_COMMAND_SNIPPETS.slice(),
    commandDraft: "",
    commandLastRunId: null,
    combatCompact: false,
    bagOpenPreferred: false,
    panelOpacity: {},
    partyBuffMode: "auto",
    partyRosterShow: "all",
    meterInstances: defaultMeterInstances(),
    metersLocked: true,
    windowsLocked: true,
    meterAlwaysShowSelf: true,
    meterWindowGrouping: true,
    meterBookmarks: [],
    marketFavoriteKeys: [],
    meterRecentReports: [],
    metersHidden: false,
    hudDensity: "auto",
    worldOverlayEnabled: true,
    combatTextEnabled: true,
    combatText: { ...COMBAT_TEXT_PREFS_CURRENT },
    worldWheelZoomEnabled: true,
    cameraJoystickSide: "left",
    phoneHudVisible: {},
    phoneHomeScreens: defaultPhoneHomeScreens(),
  };
}

/** In-memory snapshot — avoid mid-render localStorage thrash. */
let settingsCache: CommUiSettings | null = null;

function readSettingsFromStorage(): CommUiSettings {
  try {
    const raw = window.localStorage?.getItem(KEY);
    if (!raw) return freshDefaults();
    const parsed = JSON.parse(raw);
    const next = migrate(parsed);
    // Strip retired minimapMode (follow/fit/auto) from old saves.
    if (
      parsed &&
      typeof parsed === "object" &&
      Object.prototype.hasOwnProperty.call(parsed, "minimapMode")
    ) {
      writeSettingsToStorage(next);
    }
    return next;
  } catch {
    return freshDefaults();
  }
}

function writeSettingsToStorage(next: CommUiSettings): void {
  try {
    window.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore quota / private mode
  }
}

/** Cached settings snapshot (loads once until patched). */
export function getSettings(): CommUiSettings {
  if (!settingsCache) settingsCache = readSettingsFromStorage();
  return settingsCache;
}

/** Alias kept for call sites; returns the cached snapshot. */
export function loadSettings(): CommUiSettings {
  return getSettings();
}

/**
 * Merge a partial into the cached snapshot and persist.
 * Prefer this over load+save mid-render.
 */
export type SettingsPatch = Partial<CommUiSettings> & {
  replacePhoneHudVisible?: boolean;
};

export function patchSettings(partial: SettingsPatch): CommUiSettings {
  const replacePhoneHudVisible = partial.replacePhoneHudVisible === true;
  const { replacePhoneHudVisible: _drop, ...settingsPartial } = partial;
  void _drop;
  const current = getSettings();
  const next: CommUiSettings = {
    ...current,
    ...settingsPartial,
  };
  if (partial.theme != null) next.theme = normalizeThemeId(partial.theme);
  if (partial.themeFont != null) {
    next.themeFont = normalizeThemeFont(partial.themeFont);
  }
  if (partial.unitFramePortraits != null) {
    next.unitFramePortraits = normalizeUnitFramePortraits({
      ...current.unitFramePortraits,
      ...partial.unitFramePortraits,
    });
  }
  if (partial.combatChannels) {
    next.combatChannels = normalizeChannels(partial.combatChannels);
  }
  if (partial.barChannel != null) {
    next.barChannel = normalizeBarChannel(partial.barChannel);
  }
  if (partial.layoutProfileMode != null) {
    next.layoutProfileMode = normalizeLayoutProfileMode(
      partial.layoutProfileMode,
    );
  }
  if (partial.panelLayoutsByProfile) {
    next.panelLayoutsByProfile = mergeLayoutsByProfile({
      ...current.panelLayoutsByProfile,
      ...partial.panelLayoutsByProfile,
    });
  }
  if (partial.panelLayout) {
    const profile = resolveLayoutProfile(next.layoutProfileMode);
    const merged = mergeLayout(
      {
        ...(current.panelLayoutsByProfile?.[profile] || current.panelLayout),
        ...partial.panelLayout,
      },
      profile,
    );
    next.panelLayout = merged;
    next.panelLayoutsByProfile = {
      ...next.panelLayoutsByProfile,
      [profile]: merged,
    };
  }
  // Keep flat panelLayout mirrored to the active profile.
  if (
    !partial.panelLayout &&
    (partial.panelLayoutsByProfile || partial.layoutProfileMode != null)
  ) {
    next.panelLayout = layoutForProfile(next);
  }
  if (partial.panelVisible) {
    next.panelVisible = mergePanelVisible({
      ...current.panelVisible,
      ...partial.panelVisible,
    });
  }
  if (partial.hudDensity != null) {
    next.hudDensity = normalizeHudDensity(partial.hudDensity);
  }
  if (typeof partial.worldOverlayEnabled === "boolean") {
    next.worldOverlayEnabled = partial.worldOverlayEnabled;
  }
  if (typeof partial.combatTextEnabled === "boolean") {
    next.combatTextEnabled = partial.combatTextEnabled;
  }
  if (partial.combatText != null) {
    next.combatText = normalizeCombatTextPrefs({
      ...current.combatText,
      ...partial.combatText,
    });
  }
  if (partial.gameFpsCap != null) {
    next.gameFpsCap = normalizeGameFpsCap(partial.gameFpsCap);
  }
  if (typeof partial.gameFpsCapWhenHidden === "boolean") {
    next.gameFpsCapWhenHidden = partial.gameFpsCapWhenHidden;
  }
  if (typeof partial.gameFpsCapWhenBlurred === "boolean") {
    next.gameFpsCapWhenBlurred = partial.gameFpsCapWhenBlurred;
  }
  if (typeof partial.gameFpsPauseWhenCovered === "boolean") {
    next.gameFpsPauseWhenCovered = partial.gameFpsPauseWhenCovered;
  }
  if (partial.gameRenderScale != null) {
    next.gameRenderScale = normalizeGameRenderScale(partial.gameRenderScale);
  }
  if (typeof partial.worldWheelZoomEnabled === "boolean") {
    next.worldWheelZoomEnabled = partial.worldWheelZoomEnabled;
  }
  if (partial.cameraJoystickSide != null) {
    next.cameraJoystickSide = normalizeCameraJoystickSide(
      partial.cameraJoystickSide,
    );
  }
  if (settingsPartial.phoneHudVisible !== undefined) {
    if (replacePhoneHudVisible) {
      next.phoneHudVisible = { ...settingsPartial.phoneHudVisible };
    } else if (settingsPartial.phoneHudVisible) {
      next.phoneHudVisible = {
        ...(current.phoneHudVisible || {}),
        ...settingsPartial.phoneHudVisible,
      };
    }
  }
  if (partial.phoneHomeScreens) {
    next.phoneHomeScreens = normalizePhoneHomeScreens(partial.phoneHomeScreens);
  }
  if (partial.commandSnippets) {
    next.commandSnippets = normalizeSnippets(partial.commandSnippets);
  }
  if (typeof partial.commandDraft === "string") {
    next.commandDraft = partial.commandDraft;
  }
  if (partial.commandLastRunId === null) {
    next.commandLastRunId = null;
  } else if (typeof partial.commandLastRunId === "string") {
    next.commandLastRunId = partial.commandLastRunId || null;
  }
  if (typeof partial.mailDraft === "string") {
    next.mailDraft = partial.mailDraft;
  }
  if (partial.mailLastTo) {
    next.mailLastTo = partial.mailLastTo
      .map(String)
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof partial.mailPill === "string") {
    next.mailPill = partial.mailPill;
  }
  if (typeof partial.minimapZoom === "number") {
    next.minimapZoom = clampMinimapZoom(partial.minimapZoom);
  }
  if (typeof partial.worldZoom === "number") {
    next.worldZoom = clampWorldZoom(partial.worldZoom);
  }
  if (typeof partial.worldFov === "number") {
    next.worldFov = clampWorldFov(partial.worldFov);
  }
  if (partial.minimapBg != null) {
    next.minimapBg = normalizeMinimapBgMode(partial.minimapBg);
  }
  if (typeof partial.mailCollapseRepeats === "boolean") {
    next.mailCollapseRepeats = partial.mailCollapseRepeats;
  }
  if (partial.mailBrowseMode === "messages" || partial.mailBrowseMode === "items") {
    next.mailBrowseMode = partial.mailBrowseMode;
  }
  if (partial.mailItemsGroup === "all" || partial.mailItemsGroup === "recipient") {
    next.mailItemsGroup = partial.mailItemsGroup;
  }
  if (typeof partial.combatCompact === "boolean") {
    next.combatCompact = partial.combatCompact;
  }
  if (typeof partial.bagOpenPreferred === "boolean") {
    next.bagOpenPreferred = partial.bagOpenPreferred;
  }
  if (partial.panelOpacity) {
    next.panelOpacity = mergePanelOpacity({
      ...current.panelOpacity,
      ...partial.panelOpacity,
    });
  }
  if (partial.partyBuffMode != null) {
    next.partyBuffMode = normalizePartyBuffMode(partial.partyBuffMode);
  }
  if (partial.partyRosterShow != null) {
    next.partyRosterShow = normalizePartyRosterShow(partial.partyRosterShow);
  }
  if (partial.meterInstances) {
    const closedForNorm =
      partial.meterClosedInstances != null
        ? normalizeMeterClosedInstances(partial.meterClosedInstances)
        : normalizeMeterClosedInstances(current.meterClosedInstances);
    next.meterInstances = normalizeMeterInstances(partial.meterInstances, {
      closedIds: meterClosedIdList(closedForNorm),
    });
  }
  if (typeof partial.windowsLocked === "boolean") {
    next.windowsLocked = partial.windowsLocked;
    next.metersLocked = partial.windowsLocked;
  } else if (typeof partial.metersLocked === "boolean") {
    next.metersLocked = partial.metersLocked;
    next.windowsLocked = partial.metersLocked;
  }
  if (typeof partial.meterAlwaysShowSelf === "boolean") {
    next.meterAlwaysShowSelf = partial.meterAlwaysShowSelf;
  }
  if (typeof partial.meterWindowGrouping === "boolean") {
    next.meterWindowGrouping = partial.meterWindowGrouping;
  }
  if (partial.meterBookmarks) {
    next.meterBookmarks = normalizeMeterBookmarks(partial.meterBookmarks);
  }
  if (partial.marketFavoriteKeys) {
    next.marketFavoriteKeys = normalizeMarketFavoriteKeys(
      partial.marketFavoriteKeys,
    );
  }
  if (partial.meterRecentReports) {
    next.meterRecentReports = partial.meterRecentReports.slice(0, 10);
  }
  if (typeof partial.metersHidden === "boolean") {
    next.metersHidden = partial.metersHidden;
  }
  if (partial.windowNumberById) {
    next.windowNumberById = { ...partial.windowNumberById };
  }
  if (
    typeof partial.nextWindowNumber === "number" &&
    partial.nextWindowNumber > 0
  ) {
    next.nextWindowNumber = Math.floor(partial.nextWindowNumber);
  }
  if (partial.meterClosedInstances) {
    next.meterClosedInstances = normalizeMeterClosedInstances(
      partial.meterClosedInstances,
    );
  }
  if (typeof partial.setupWizardDone === "boolean") {
    next.setupWizardDone = partial.setupWizardDone;
  }
  if (partial.changelogSeenId !== undefined) {
    next.changelogSeenId = partial.changelogSeenId;
  }
  if (partial.serverUpdateNotesSeenDeploy !== undefined) {
    next.serverUpdateNotesSeenDeploy =
      typeof partial.serverUpdateNotesSeenDeploy === "string"
        ? partial.serverUpdateNotesSeenDeploy
        : null;
  }
  if (partial.toursCompleted) {
    next.toursCompleted = { ...partial.toursCompleted };
  }
  if (partial.emoteFx != null) {
    // byId is replace-on-write when provided (callers pass the full map).
    next.emoteFx = normalizeEmoteFxPrefs({
      ...current.emoteFx,
      ...partial.emoteFx,
      byId:
        partial.emoteFx.byId != null
          ? partial.emoteFx.byId
          : current.emoteFx && current.emoteFx.byId
            ? current.emoteFx.byId
            : {},
    });
  }
  delete next.combatVisible;
  settingsCache = next;
  writeSettingsToStorage(next);
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(
        new CustomEvent("ecu:settings", { detail: partial }),
      );
    } catch {
      /* ignore */
    }
  }
  return next;
}

/** @deprecated prefer patchSettings — same behavior. */
export function saveSettings(partial: Partial<CommUiSettings>): CommUiSettings {
  return patchSettings(partial);
}

export function savePanelPos(
  id: PanelId,
  pos: PanelPos,
  profile?: ViewportProfile,
): CommUiSettings {
  const settings = getSettings();
  const resolved = profile || resolveLayoutProfile(settings.layoutProfileMode);
  return saveSettings({
    panelLayoutsByProfile: {
      [resolved]: {
        ...(settings.panelLayoutsByProfile?.[resolved] || {}),
        [id]: pos,
      },
    },
    panelLayout: { [id]: pos },
  });
}

/** Persist several panel positions (edge-group moves). */
export function savePanelPositions(
  updates: PanelLayoutMap,
  profile?: ViewportProfile,
): CommUiSettings {
  const settings = getSettings();
  const resolved = profile || resolveLayoutProfile(settings.layoutProfileMode);
  return saveSettings({
    panelLayoutsByProfile: {
      [resolved]: {
        ...(settings.panelLayoutsByProfile?.[resolved] || {}),
        ...updates,
      },
    },
    panelLayout: { ...updates },
  });
}

export function savePanelVisible(
  id: PanelId,
  visible: boolean,
): CommUiSettings {
  return saveSettings({ panelVisible: { [id]: visible } });
}

/** Reset meter windows to the built-in default set (DPS / HPS). */
export function resetMeterInstances(): CommUiSettings {
  return saveSettings({
    meterInstances: defaultMeterInstances(),
    metersLocked: true,
    windowsLocked: true,
  });
}

/** Reset the active (or given) profile back to its built-in defaults. */
export function resetPanelLayout(profile?: ViewportProfile): CommUiSettings {
  const settings = getSettings();
  const resolved = profile || resolveLayoutProfile(settings.layoutProfileMode);
  const defaults = mergeLayout(null, resolved);
  return saveSettings({
    panelLayoutsByProfile: {
      ...settings.panelLayoutsByProfile,
      [resolved]: defaults,
    },
    panelLayout: defaults,
  });
}

/** Replace profile layouts from an import payload. */
export function importPanelLayouts(
  layoutsByProfile: PanelLayoutsByProfile,
): CommUiSettings {
  const merged = mergeLayoutsByProfile(layoutsByProfile, null);
  return saveSettings({
    panelLayoutsByProfile: {
      ...getSettings().panelLayoutsByProfile,
      ...merged,
    },
  });
}

/**
 * Import a layout package: HUD profiles, and optionally meters.
 * Missing meterInstances leaves existing meters untouched (v1 exports).
 */
export function importLayoutPackage(pkg: {
  layoutsByProfile: PanelLayoutsByProfile;
  meterInstances?: MeterInstance[];
}): CommUiSettings {
  let next = importPanelLayouts(pkg.layoutsByProfile);
  if (pkg.meterInstances) {
    next = saveSettings({
      meterInstances: normalizeMeterInstances(pkg.meterInstances),
    });
  }
  return next;
}
