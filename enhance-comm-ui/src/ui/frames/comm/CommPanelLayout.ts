/**
 * Comm overlay panel tree — extracted from CommUI.
 */

import { e } from "../../../host/react";
import type { GameSnapshot } from "../../../tick";
import { resolveTarget } from "../../../tick";
import {
  activeBosses,
  findEntity,
  findLocalSelf,
  aggroMobsForFramedEntity,
} from "../../../queries/entities";
import type { CombatSignals } from "../../../queries/combatSignals";
import { type PanelId, type PanelPos } from "../../../lib/layout";
import type { PanelGroupDragOpts } from "../../../lib/panelGroupDrag";
import {
  canCloseWindow,
  canGroupWindow,
  canResizeWindow,
} from "../../../lib/commWindow";
import {
  canAutoSizeWindow,
  panelIsContextEmpty,
  windowFramePersist,
} from "../../../lib/panelCatalog";
import {
  panelHasChromeClose,
  resolvePanelClose,
} from "../../../lib/panelClose";
import { commWindowHasSnap, type CommWindowGraphState } from "../../../lib/commWindowGroup";
import type { ViewportProfile } from "../../../lib/viewport";
import type { MeterInstance } from "../../../meters/meterTypes";
import { PositionedPanel } from "../../chrome/PositionedPanel";
import { Players } from "../Players";
import { getMapData, MapInfo } from "../MapInfo";
import { InstancePanel } from "../CryptProgress";
import { InstanceRunPanel } from "../InstanceRunPanel";
import { ServerInfo } from "../ServerInfo";
import { Enemies } from "../Enemies";
import { EntityInfo } from "../EntityInfo";
import { StockInfoPanel } from "../InfoDialogPanel";
import {
  PlayerFrame,
  UNIT_FRAME_STYLE,
  UNIT_FRAME_STYLE_PHONE,
} from "../PlayerRow";
import { TargetFrame } from "../TargetFrame";
import { activeTheme } from "../../../themes";
import { BossBarPanel } from "../BossBarPanel";
import { AbilityTimelinePanel } from "../AbilityTimelinePanel";
import { AbilityTimelineBigIconPanel } from "../AbilityTimelineBigIconPanel";
import { AbilityTimelineHighlightPanel } from "../AbilityTimelineHighlightPanel";
import { ThreatTable } from "../ThreatTable";
import { FarmPanel } from "../FarmPanel";
import { Minimap } from "../Minimap";
import { CommandPanel } from "../CommandPanel";
import { ChatPanel } from "../chat/ChatPanel";
import { BagPanel } from "../BagPanel";
import { MarketPanel } from "../MarketPanel";
import { BankPanel } from "../BankPanel";
import { MailPanel } from "../mail/MailPanel";
import {
  BOSS_BAR_PANEL_STYLE,
  ABILITY_TIMELINE_PANEL_STYLE,
  ABILITY_TIMELINE_BIGICON_PANEL_STYLE,
  ABILITY_TIMELINE_HIGHLIGHT_PANEL_STYLE,
  CHIP_HUD_PANEL_STYLE,
  CHAT_PANEL_STYLE,
  COMMAND_PANEL_STYLE,
  INSTANCE_PANEL_STYLE,
  INSTANCE_RUN_PANEL_STYLE,
  INFO_DIALOG_PANEL_STYLE,
  KILLS_PANEL_STYLE,
  MAIL_PANEL_STYLE,
  MARKET_PANEL_STYLE,
  MINIMAP_PANEL_STYLE,
  PAPERDOLL_PANEL_STYLE,
  PLAYERS_PANEL_STYLE,
  THREAT_PANEL_STYLE,
  BAG_PANEL_STYLE,
} from "../../../lib/frameSizes";
import { nearbyBuyOrdersRevision } from "../../../lib/tradeHelpers";
import {
  isPhoneHomeWidget,
  panelOnPhoneHomeScreen,
  type PhoneHomeScreen,
} from "../../../lib/phoneHomePages";

export type CommPanelOpts = {
  style?: Record<string, any>;
  empty?: boolean;
  hiddenBodyStyle?: Record<string, any>;
  interactiveBody?: boolean;
  editChrome?: "full" | "grip" | "anchors";
};

export type CommPanelLayoutDeps = {
  snap: GameSnapshot;
  layoutEdit: boolean;
  layout: Record<PanelId, PanelPos>;
  meterInstances: MeterInstance[];
  getGraphState: () => CommWindowGraphState;
  viewportProfile: ViewportProfile;
  /** Active phone home screen — gates home widgets on phone. */
  phoneHomeScreen?: PhoneHomeScreen | null;
  visible: (id: PanelId) => boolean;
  opacityFor: (id: PanelId) => number;
  onMove: (id: PanelId, pos: PanelPos) => void;
  onMoveEnd?: (id: PanelId, pos: PanelPos, opts?: PanelGroupDragOpts) => void;
  /** Persist HUD frame size after corner-grip resize. */
  onResizeFrame?: (id: PanelId, size: { w: number; h: number }) => void;
  onAutoSizeChange?: (
    id: PanelId,
    autoSize: boolean,
    size?: { w: number; h: number },
  ) => void;
  onPanelDragStart?: (id: PanelId) => void;
  onPanelDragMove?: (id: PanelId, opts?: PanelGroupDragOpts) => void;
  ungroupPanel?: (id: PanelId) => void;
  panelSnapDragId?: string | null;
  panelSnapPeerId?: string | null;
  /** Ephemeral bring-to-front z for HUD panels (shared stack with meters). */
  panelFrontZ?: Partial<Record<PanelId, number>>;
  onActivatePanel?: (id: PanelId) => void;
  /** Stable window numbers (HUD + meters share one pool). */
  windowNumberById?: Record<string, number>;
  showWindowIds?: boolean;
  onWindowScale?: (id: string, scale: number) => void;
  panelIsLocked: (id: PanelId) => boolean;
  setPanelLocked: (id: PanelId, locked: boolean) => void;
  altHeld: boolean;
  closedWindows?: Array<{ id: string; label: string }>;
  onReopenWindow?: (id: string) => void;
  setVisible: (id: PanelId, visible: boolean) => void;
  setOpacity: (id: PanelId, value: number) => void;
  selectedEntity: string | undefined;
  setSelectedEntity: (entity: string | undefined) => void;
  closePaperdoll: () => void;
  focusUnitId: string | null | undefined;
  combat: CombatSignals;
  commandSeed: string | null;
  commandOpenSeq: number;
  chatSeed: string | null;
  chatWhisperTo: string | null;
  chatOpenSeq: number;
  marketMerchant: string | null;
  marketDesk: "buy" | "sell" | null;
  marketOpenSeq: number;
  bagOpen: boolean;
  bagRefreshing: boolean;
  buffInfoOpen: boolean;
  setBuffInfoOpen: (open: boolean) => void;
  itemInfoOpen: boolean;
  setItemInfoOpen: (open: boolean) => void;
};

function createPanelRenderer(deps: CommPanelLayoutDeps) {
  const ctx = {
    map: getMapData(deps.snap.entities).map,
    hasEnemies: deps.combat.hasEnemies,
    hasBosses: deps.combat.hasBosses,
    hasAbilityCasters: deps.combat.hasAbilityCasters,
    hasThreat: deps.combat.hasThreat,
  };
  return (id: PanelId, child: any, opts?: CommPanelOpts) => {
    const isClosablePanel = canCloseWindow(id);
    const closeDeps = {
      setVisible: deps.setVisible,
      selectedEntity: deps.selectedEntity,
      closePaperdoll: deps.closePaperdoll,
      buffInfoOpen: deps.buffInfoOpen,
      itemInfoOpen: deps.itemInfoOpen,
    };
    const onClose = resolvePanelClose(id, closeDeps);
    const hasChromeClose = panelHasChromeClose(id, closeDeps);
    const phoneScreen =
      deps.viewportProfile === "phone" && !deps.layoutEdit
        ? deps.phoneHomeScreen
        : null;
    let isHidden = isClosablePanel && !deps.visible(id);
    if (phoneScreen && isPhoneHomeWidget(id)) {
      // Home-screen membership is the show/hide truth for widgets.
      if (!panelOnPhoneHomeScreen(id, phoneScreen)) return null;
      isHidden = false;
    } else if (isHidden && !deps.layoutEdit) {
      return null;
    }
    const empty = opts?.empty === true || panelIsContextEmpty(id, ctx);
    if (empty && !deps.layoutEdit) return null;
    const locked = deps.panelIsLocked(id);
    // Buff/item hosts stay mounted when idle (stock writers). Ephemeral tips:
    // never leave unlocked arrange chrome parked (ghost "Buff info" strip);
    // Alt still unlocks move like other panels. Party is always on-screen.
    const infoPanel = id === "buffInfo" || id === "itemInfo";
    const infoIdle =
      (id === "buffInfo" && !deps.buffInfoOpen) ||
      (id === "itemInfo" && !deps.itemInfoOpen);
    const playArrange =
      !deps.layoutEdit &&
      (!locked || deps.altHeld) &&
      id !== "toggles" &&
      !infoIdle &&
      !(infoPanel && !deps.altHeld);
    const groupable = canGroupWindow(id);
    const grouped =
      groupable &&
      commWindowHasSnap(
        { layout: deps.layout, meters: deps.meterInstances },
        id,
      );
    const classBits: string[] = [];
    if (playArrange) classBits.push("comm-pos-arrange");
    if (grouped) classBits.push("comm-pos-grouped");
    if (deps.panelSnapDragId === id) classBits.push("comm-pos-dragging");
    if (deps.panelSnapPeerId === id) classBits.push("comm-pos-snap-target");
    const frontZ = deps.panelFrontZ && deps.panelFrontZ[id];
    const style =
      typeof frontZ === "number"
        ? Object.assign({}, opts?.style, { zIndex: frontZ })
        : opts?.style;
    return e(
      PositionedPanel,
      {
        key: id,
        id,
        pos: deps.layout[id],
        editing: deps.layoutEdit,
        movable: playArrange,
        // Play-arrange HUD grip. `grip` chrome (toggles) also needs ⠿ in
        // layout edit — playArrange is false then, so keep the handle on.
        showMoveGrip: playArrange || opts?.editChrome === "grip",
        onMove: deps.onMove,
        // Always wire drag handlers — gating on playArrange cleared onMoveEnd
        // when Alt released mid-drag, before Windows delivered pointerup.
        onMoveEnd: deps.onMoveEnd,
        onDragStart: deps.onPanelDragStart,
        onDragMove: deps.onPanelDragMove
          ? (id: PanelId, _pos: PanelPos, opts?: PanelGroupDragOpts) =>
              deps.onPanelDragMove?.(id, opts)
          : undefined,
        softAvoid: groupable ? false : undefined,
        style,
        // Tip panels must not raise above paperdoll/bag — that caused the
        // floating buff chrome to steal the paperdoll × and inventory clicks.
        onActivate:
          infoPanel || !deps.onActivatePanel
            ? undefined
            : () => deps.onActivatePanel!(id),
        hidden: isHidden,
        hiddenBodyStyle: opts?.hiddenBodyStyle,
        opacity: deps.opacityFor(id),
        onOpacityChange:
          opts?.editChrome === "grip"
            ? undefined
            : (value: number) => deps.setOpacity(id, value),
        getGraphState: deps.getGraphState,
        viewportProfile: deps.viewportProfile,
        interactiveBody: opts?.interactiveBody,
        editChrome: opts?.editChrome,
        className: classBits.length ? classBits.join(" ") : undefined,
        locked,
        onToggleLock:
          id === "toggles" ||
          // Idle buff/item hosts are 0×0 — lock/☰ chrome still painted on
          // touch and looked like a mystery bar mid-map on phone.
          ((id === "buffInfo" || id === "itemInfo") &&
            !deps.layoutEdit &&
            ((id === "buffInfo" && !deps.buffInfoOpen) ||
              (id === "itemInfo" && !deps.itemInfoOpen)))
            ? undefined
            : () => deps.setPanelLocked(id, !locked),
        onUngroup:
          grouped && deps.ungroupPanel
            ? () => deps.ungroupPanel!(id)
            : undefined,
        closedWindows: deps.closedWindows,
        onReopenWindow: deps.onReopenWindow,
        onClose,
        onShow: isClosablePanel ? () => deps.setVisible(id, true) : undefined,
        // Desktop: × lives in the hover arrange strip. Phone has no hover and
        // hides locked arrange chrome — keep a corner × always tappable so
        // paperdoll / bag / tips can still dismiss.
        closePlacement: hasChromeClose
          ? deps.viewportProfile === "phone"
            ? "corner"
            : "above"
          : undefined,
        closeOnHoverOnly:
          hasChromeClose && deps.viewportProfile !== "phone"
            ? true
            : undefined,
        windowNumber: deps.windowNumberById
          ? deps.windowNumberById[id]
          : undefined,
        showWindowIds: deps.showWindowIds,
        onWindowScale: deps.onWindowScale
          ? (scale: number) => deps.onWindowScale!(id, scale)
          : undefined,
        // Layout toggle is chrome-only. Bag / chips stay content-sized.
        showResizeHandles: canResizeWindow(id),
        resizeAxes: windowFramePersist(id) === "w" ? "w" : "wh",
        onResizeFrame:
          canResizeWindow(id) && deps.onResizeFrame
            ? (size: { w: number; h: number }) => deps.onResizeFrame!(id, size)
            : undefined,
        onAutoSizeChange:
          canAutoSizeWindow(id) && deps.onAutoSizeChange
            ? (autoSize: boolean, size?: { w: number; h: number }) =>
                deps.onAutoSizeChange!(id, autoSize, size)
            : undefined,
      },
      child,
    );
  };
}

export function renderCommPanels(deps: CommPanelLayoutDeps): any[] {
  const panel = createPanelRenderer(deps);
  const snap = deps.snap;

  const isObserving =
    (snap.observingId != null && snap.observingId !== "") || !!snap.observing;
  let framePlayer = snap.observing;
  let frameTarget = snap.target;
  if (!isObserving) {
    // Self is merged into snap.entities; prefer explicit focus, else local me.
    framePlayer =
      (deps.focusUnitId
        ? findEntity(snap.entities, deps.focusUnitId)
        : undefined) ||
      findLocalSelf(snap.entities) ||
      undefined;
    frameTarget = resolveTarget(framePlayer);
  }
  const byTarget = deps.combat.byTarget;
  // A boss already has its bar; a theme may drop the second copy while that bar is open.
  const targetId = frameTarget ? String(frameTarget.id) : "";
  if (
    targetId &&
    activeTheme().hideBossTarget &&
    deps.visible("bossBar") &&
    activeBosses(snap.entities).some((boss) => String(boss.id) === targetId)
  ) {
    frameTarget = undefined;
  }

  // Context empty-hide (panelIsContextEmpty): keep panelVisible default-on so
  // instance / combat panels auto-appear, but do not mount opaque shells when
  // the current map has no content — also keeps them out of edge-snap peers.

  return [
    panel(
      "players",
      e(Players, {
        entities: snap.entities,
        byTarget,
        setSelectedEntity: deps.setSelectedEntity,
        selectedEntity: deps.selectedEntity,
        observingId: snap.observingId,
        layoutEdit: deps.layoutEdit,
      }),
      { style: PLAYERS_PANEL_STYLE },
    ),

    panel(
      "enemies",
      e(Enemies, {
        entities: snap.entities,
        setSelectedEntity: deps.setSelectedEntity,
        selectedEntity: deps.selectedEntity,
      }),
      {
        style: {
          width: "auto",
          maxWidth: "min(420px, 78vw)",
          textAlign: "right",
        },
      },
    ),

    panel(
      "serverInfo",
      e(ServerInfo, {
        S: snap.S,
        serverRegion: snap.serverRegion,
        serverIdentifier: snap.serverIdentifier,
      }),
      { style: CHIP_HUD_PANEL_STYLE },
    ),

    panel("mapInfo", e(MapInfo, { entities: snap.entities }), {
      style: CHIP_HUD_PANEL_STYLE,
    }),

    panel(
      "minimap",
      e(Minimap, {
        layoutEdit: deps.layoutEdit,
        setSelectedEntity: deps.setSelectedEntity,
        selectedEntity: deps.selectedEntity,
      }),
      {
        style: MINIMAP_PANEL_STYLE,
        hiddenBodyStyle: MINIMAP_PANEL_STYLE,
      },
    ),

    panel(
      "instanceRun",
      e(InstanceRunPanel, {
        entities: snap.entities,
        layoutEdit: deps.layoutEdit,
      }),
      {
        style: INSTANCE_RUN_PANEL_STYLE,
        hiddenBodyStyle: INSTANCE_RUN_PANEL_STYLE,
      },
    ),

    panel(
      "instance",
      e(InstancePanel, {
        entities: snap.entities,
        layoutEdit: deps.layoutEdit,
        setSelectedEntity: deps.setSelectedEntity,
      }),
      {
        style: INSTANCE_PANEL_STYLE,
        hiddenBodyStyle: INSTANCE_PANEL_STYLE,
      },
    ),

    panel(
      "bossBar",
      e(BossBarPanel, {
        entities: snap.entities,
        observing: snap.observing,
        setSelectedEntity: deps.setSelectedEntity,
        layoutEdit: deps.layoutEdit,
      }),
      {
        style: BOSS_BAR_PANEL_STYLE,
      },
    ),

    panel(
      "abilityTimeline",
      e(AbilityTimelinePanel, {
        entities: snap.entities,
        selectedEntity: deps.selectedEntity,
        observing: snap.observing,
        layoutEdit: deps.layoutEdit,
      }),
      {
        style: ABILITY_TIMELINE_PANEL_STYLE,
        hiddenBodyStyle: ABILITY_TIMELINE_PANEL_STYLE,
      },
    ),

    panel(
      "abilityTimelineBigIcon",
      e(AbilityTimelineBigIconPanel, {
        entities: snap.entities,
        selectedEntity: deps.selectedEntity,
        observing: snap.observing,
        layoutEdit: deps.layoutEdit,
      }),
      {
        style: ABILITY_TIMELINE_BIGICON_PANEL_STYLE,
        hiddenBodyStyle: ABILITY_TIMELINE_BIGICON_PANEL_STYLE,
      },
    ),

    panel(
      "abilityTimelineHighlight",
      e(AbilityTimelineHighlightPanel, {
        entities: snap.entities,
        selectedEntity: deps.selectedEntity,
        observing: snap.observing,
        layoutEdit: deps.layoutEdit,
      }),
      {
        style: ABILITY_TIMELINE_HIGHLIGHT_PANEL_STYLE,
        hiddenBodyStyle: ABILITY_TIMELINE_HIGHLIGHT_PANEL_STYLE,
      },
    ),

    deps.selectedEntity || deps.layoutEdit
      ? panel(
          "paperdoll",
          e(EntityInfo, {
            entities: snap.entities,
            selectedEntity: deps.selectedEntity,
            layoutEdit: deps.layoutEdit,
            observing: snap.observing,
          }),
          { style: PAPERDOLL_PANEL_STYLE },
        )
      : null,

    panel(
      "market",
      e(MarketPanel, {
        entities: snap.entities,
        observing: snap.observing,
        layoutEdit: deps.layoutEdit,
        seedMerchant: deps.marketMerchant,
        seedDesk: deps.marketDesk,
        seedSeq: deps.marketOpenSeq,
        phoneUi: deps.viewportProfile === "phone",
        onFrameSizeRestore: deps.onResizeFrame
          ? (size: { w: number; h: number }) =>
              deps.onResizeFrame!("market", size)
          : undefined,
        onRequestClose: () => deps.setVisible("market", false),
      }),
      {
        style: MARKET_PANEL_STYLE,
        hiddenBodyStyle: MARKET_PANEL_STYLE,
        interactiveBody: true,
      },
    ),

    panel(
      "bank",
      e(BankPanel, {
        layoutEdit: deps.layoutEdit,
        phoneUi: deps.viewportProfile === "phone",
        onFrameSizeRestore: deps.onResizeFrame
          ? (size: { w: number; h: number }) =>
              deps.onResizeFrame!("bank", size)
          : undefined,
        onRequestClose: () => deps.setVisible("bank", false),
      }),
      {
        style: MARKET_PANEL_STYLE,
        hiddenBodyStyle: MARKET_PANEL_STYLE,
        interactiveBody: true,
      },
    ),

    panel(
      "buffInfo",
      e(StockInfoPanel, {
        kind: "buff",
        layoutEdit: deps.layoutEdit,
        onOpenChange: deps.setBuffInfoOpen,
      }),
      {
        // Collapse when idle so a leftover layout frame cannot cover paperdoll ×.
        style: Object.assign(
          {},
          INFO_DIALOG_PANEL_STYLE,
          {
            zIndex: deps.layoutEdit ? 45 : 35,
          },
          deps.layoutEdit || deps.buffInfoOpen
            ? null
            : {
                width: 0,
                height: 0,
                minWidth: 0,
                minHeight: 0,
                maxWidth: 0,
                maxHeight: 0,
                overflow: "hidden",
                opacity: 0,
              },
        ),
      },
    ),

    panel(
      "itemInfo",
      e(StockInfoPanel, {
        kind: "item",
        layoutEdit: deps.layoutEdit,
        onOpenChange: deps.setItemInfoOpen,
      }),
      {
        style: Object.assign(
          {},
          INFO_DIALOG_PANEL_STYLE,
          {
            zIndex: deps.layoutEdit ? 45 : 35,
          },
          deps.layoutEdit || deps.itemInfoOpen
            ? null
            : {
                width: 0,
                height: 0,
                minWidth: 0,
                minHeight: 0,
                maxWidth: 0,
                maxHeight: 0,
                overflow: "hidden",
                opacity: 0,
              },
        ),
      },
    ),

    panel("kills", e(FarmPanel), {
      style: KILLS_PANEL_STYLE,
      hiddenBodyStyle: KILLS_PANEL_STYLE,
      interactiveBody: true,
    }),

    panel(
      "command",
      e(CommandPanel, {
        seedDraft: deps.commandSeed,
        openSeq: deps.commandOpenSeq,
        phoneUi: deps.viewportProfile === "phone",
        onFrameSizeRestore: deps.onResizeFrame
          ? (size: { w: number; h: number }) =>
              deps.onResizeFrame!("command", size)
          : undefined,
        onRequestClose: () => deps.setVisible("command", false),
      }),
      {
        style: COMMAND_PANEL_STYLE,
        hiddenBodyStyle: COMMAND_PANEL_STYLE,
        interactiveBody: true,
      },
    ),

    panel(
      "chat",
      e(ChatPanel, {
        seedDraft: deps.chatSeed,
        seedWhisperTo: deps.chatWhisperTo,
        openSeq: deps.chatOpenSeq,
        phoneUi: deps.viewportProfile === "phone",
        onFrameSizeRestore: deps.onResizeFrame
          ? (size: { w: number; h: number }) =>
              deps.onResizeFrame!("chat", size)
          : undefined,
        onRequestClose: () => deps.setVisible("chat", false),
      }),
      {
        style: CHAT_PANEL_STYLE,
        hiddenBodyStyle: CHAT_PANEL_STYLE,
        interactiveBody: true,
      },
    ),

    panel(
      "mail",
      e(MailPanel, {
        phoneUi: deps.viewportProfile === "phone",
        onFrameSizeRestore: deps.onResizeFrame
          ? (size: { w: number; h: number }) =>
              deps.onResizeFrame!("mail", size)
          : undefined,
        onRequestClose: () => deps.setVisible("mail", false),
      }),
      {
        style: MAIL_PANEL_STYLE,
        hiddenBodyStyle: MAIL_PANEL_STYLE,
        interactiveBody: true,
      },
    ),

    deps.bagOpen || deps.bagRefreshing || deps.layoutEdit
      ? panel(
          "bag",
          e(BagPanel, {
            layoutEdit: deps.layoutEdit,
            phoneUi: deps.viewportProfile === "phone",
            tradeRevision: nearbyBuyOrdersRevision(
              snap.entities,
              snap.observing,
            ),
            onFrameSizeRestore: deps.onResizeFrame
              ? (size: { w: number; h: number }) =>
                  deps.onResizeFrame!("bag", size)
              : undefined,
            onRequestClose: () => deps.setVisible("bag", false),
          }),
          {
            style: deps.layoutEdit ? BAG_PANEL_STYLE : undefined,
            hiddenBodyStyle: Object.assign({}, BAG_PANEL_STYLE, {
              display: "flex",
              alignItems: "flex-start",
            }),
            interactiveBody: true,
          },
        )
      : null,

    framePlayer || deps.layoutEdit
      ? panel(
          "playerFrame",
          e(PlayerFrame, {
            observing: framePlayer,
            aggroMobs: aggroMobsForFramedEntity(byTarget, framePlayer),
            setSelectedEntity: deps.setSelectedEntity,
            layoutEdit: deps.layoutEdit,
            compact: deps.viewportProfile === "phone",
          }),
          {
            style:
              deps.viewportProfile === "phone"
                ? UNIT_FRAME_STYLE_PHONE
                : UNIT_FRAME_STYLE,
          },
        )
      : null,

    frameTarget || deps.layoutEdit
      ? panel(
          "targetFrame",
          e(TargetFrame, {
            observing: framePlayer,
            target: frameTarget,
            aggroMobs: aggroMobsForFramedEntity(byTarget, frameTarget),
            setSelectedEntity: deps.setSelectedEntity,
            layoutEdit: deps.layoutEdit,
            compact: deps.viewportProfile === "phone",
          }),
          {
            style:
              deps.viewportProfile === "phone"
                ? UNIT_FRAME_STYLE_PHONE
                : UNIT_FRAME_STYLE,
          },
        )
      : null,

    panel(
      "threat",
      e(ThreatTable, {
        entities: snap.entities,
        byTarget,
        observingId: snap.observingId,
        layoutEdit: deps.layoutEdit,
        setSelectedEntity: deps.setSelectedEntity,
      }),
      {
        style: THREAT_PANEL_STYLE,
        hiddenBodyStyle: THREAT_PANEL_STYLE,
      },
    ),
  ];
}

/** Wrap control strip in the toggles positioned panel. */
export function renderCommTogglesPanel(
  deps: CommPanelLayoutDeps,
  controlStrip: any,
): any {
  const panel = createPanelRenderer(deps);
  return panel("toggles", controlStrip, {
    interactiveBody: true,
    editChrome: "grip",
    style: { zIndex: 100 },
  });
}
