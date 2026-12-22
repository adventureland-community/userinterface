import { getReact, e } from "../../host/react";
import type { GameSnapshot } from "../../tick";
import { updateMeterContext } from "../../meters/meterEngine";
import { updateFarmContext } from "../../kpi/farmSession";
import { getSettings, patchSettings } from "../../lib/settings";
import { subscribeCommanderOpen } from "../../host/commander";
import { setChatPanelOpen, subscribeChatOpen } from "../../host/chat";
import {
  openCompose,
  openNewestUnread,
  queueMailAttach,
  setMailPanelOpen,
  subscribeMailOpen,
} from "../../host/mail";
import {
  openMarket,
  setMarketPanelOpen,
  subscribeMarketOpen,
} from "../../host/market";
import {
  setBankPanelOpen,
  subscribeBankOpen,
} from "../../host/bank";
import { updateCommKeyboardHandlers } from "../../host/keyboardPolicy";
import { getObservingId } from "../../host/al";
import { info } from "../../host/dialogHost";
import { combatSignals } from "../../queries/combatSignals";
import {
  CommUISetupWizard,
  readIntroStep,
  writeIntroStep,
} from "./comm/CommUISetupWizard";
import { CommUIWhatsNew } from "./comm/CommUIWhatsNew";
import { CommUIUpdateNotes } from "./comm/CommUIUpdateNotes";
import { CommModalPortal } from "./comm/commModalPortal";
import { CHANGELOG, hasUnseenChangelog } from "../../lib/changelog";
import {
  readLastDeploy,
  subscribeUpdateNotesOpen,
  type UpdateNotesOpenMode,
} from "../../host/updateNotes";
import { useCommGuidedTours } from "../hooks/useCommGuidedTours";
import {
  triggerMeterToolbarTour,
  useContextualTourTriggers,
} from "../hooks/useContextualTourTriggers";
import { useCommMeterInstances } from "../hooks/useCommMeterInstances";
import { usePanelLayoutState } from "../hooks/usePanelLayoutState";
import { setWorldOverlaySelectedId } from "../../viz/startWorldOverlay";
import { useCommWindowActions } from "../hooks/useCommWindowActions";
import { useBagBridge } from "../hooks/useBagBridge";
import { applyBagLayoutPos } from "../../host/inventory";
import { useSelectionFromXTarget } from "../hooks/useSelectionFromXTarget";
import {
  PANEL_LABELS,
  PANEL_IDS,
  type PanelId,
  type PanelPos,
} from "../../lib/layout";
import type { PanelGroupDragOpts } from "../../lib/panelGroupDrag";
import { canCloseWindow } from "../../lib/commWindow";
import { commWindowHasSnap } from "../../lib/commWindowGroup";
import { ensureWindowNumbers } from "../../lib/commWindowNumbers";
import {
  isLayoutGuideActive,
  resetLayoutGuide,
  subscribeLayoutGuide,
} from "../../lib/layoutGuide";
import { LayoutEditChrome } from "./comm/LayoutEditChrome";
import { CommMeterAddDialog } from "./comm/CommMeterAddDialog";
import { buildCommMeterPanels } from "./comm/CommMeterPanels";
import { LayoutEditGrid } from "./comm/LayoutEditGrid";
import { CommControlStrip } from "./comm/CommControlStrip";
import { CameraJoystick } from "../chrome/CameraJoystick";
import { PhoneNavDock } from "./comm/PhoneNavDock";
import { SettingsPanel } from "./SettingsPanel";
import { findEntity } from "../../queries/entities";
import { entityHasTradeSlots } from "./comm/guidedTour/paperdollTrade";
import { isObservedSelf } from "../../host/gearObserved";
import {
  renderCommPanels,
  renderCommTogglesPanel,
} from "./comm/CommPanelLayout";
import { SnapGuideLine } from "../chrome/SnapGuideLine";
import { clearPhoneDockChrome } from "../../lib/phoneChrome";
import { panelActuallyOpen } from "../../lib/panelActuallyOpen";
import { ensurePanelShellOpen } from "../../lib/ensurePanelShellOpen";
import { isTouchishProfile } from "../../lib/viewport";
import {
  activePhoneHomeScreen,
  defaultPhoneHomeScreens,
  normalizePhoneHomeScreens,
  readStoredPhoneHomePage,
  type PhoneHomeScreen,
} from "../../lib/phoneHomePages";

export type CommUIProps = {
  snap: GameSnapshot;
};

const SETTINGS_PANEL_POS_KEY = "ecu-settings-panel-pos";
const DEFAULT_SETTINGS_POS: PanelPos = {
  x: 50,
  y: 50,
  anchor: "center",
};

function readSettingsPanelPos(): PanelPos {
  try {
    const raw =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(SETTINGS_PANEL_POS_KEY)
        : null;
    if (!raw) return { ...DEFAULT_SETTINGS_POS };
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.x !== "number" ||
      typeof parsed.y !== "number"
    ) {
      return { ...DEFAULT_SETTINGS_POS };
    }
    const anchor = String(parsed.anchor || DEFAULT_SETTINGS_POS.anchor);
    return {
      x: Math.max(0, Math.min(100, parsed.x)),
      y: Math.max(0, Math.min(100, parsed.y)),
      anchor:
        anchor === "tl" ||
        anchor === "tr" ||
        anchor === "bl" ||
        anchor === "br" ||
        anchor === "tc" ||
        anchor === "bc" ||
        anchor === "center"
          ? anchor
          : DEFAULT_SETTINGS_POS.anchor,
    };
  } catch {
    return { ...DEFAULT_SETTINGS_POS };
  }
}

function writeSettingsPanelPos(pos: PanelPos): void {
  try {
    localStorage.setItem(
      SETTINGS_PANEL_POS_KEY,
      JSON.stringify({
        x: pos.x,
        y: pos.y,
        anchor: pos.anchor,
      }),
    );
  } catch {
    /* ignore */
  }
}

export function CommUI(props: CommUIProps): any {
  const React = getReact();
  const snap = props.snap;

  const layoutState = usePanelLayoutState();
  const {
    layoutEdit,
    setLayoutEdit,
    layout,
    setLayout,
    viewportProfile,
    layoutProfileMode,
    setLayoutProfileMode,
    panelIsLocked,
    setPanelLocked,
    altHeld,
    resetLayout,
    importLayouts,
    exportLayouts,
    setVisible,
    setOpacity,
    visible,
    opacityFor,
    setPanelPos,
    hudDensity,
    setHudDensity,
    applyPhoneHudPreset,
  } = layoutState;

  const { bagOpen, bagRefreshing } = useBagBridge((open) =>
    setVisible("bag", open),
  );
  const { selectedEntity, setSelectedEntity, closePaperdoll, focusUnitId } =
    useSelectionFromXTarget(snap);

  React.useEffect(() => {
    setWorldOverlaySelectedId(selectedEntity);
  }, [selectedEntity]);

  React.useEffect(() => {
    if (!selectedEntity || layoutEdit) return;
    const ent = findEntity(snap.entities, selectedEntity);
    if (!ent || isObservedSelf(ent)) return;
    if (!entityHasTradeSlots(ent)) return;
    openMarket({
      merchantName: ent.name ? String(ent.name) : null,
      desk: "buy",
    });
  }, [selectedEntity, snap.entities, layoutEdit]);

  const [commandSeed, setCommandSeed] = React.useState(null as string | null);
  const [commandOpenSeq, setCommandOpenSeq] = React.useState(0);
  const [chatSeed, setChatSeed] = React.useState(null as string | null);
  const [chatWhisperTo, setChatWhisperTo] = React.useState(
    null as string | null,
  );
  const [chatOpenSeq, setChatOpenSeq] = React.useState(0);
  const [marketMerchant, setMarketMerchant] = React.useState(
    null as string | null,
  );
  const [marketDesk, setMarketDesk] = React.useState(
    null as "buy" | "sell" | null,
  );
  const [marketOpenSeq, setMarketOpenSeq] = React.useState(0);
  const [buffInfoOpen, setBuffInfoOpen] = React.useState(false);
  const [itemInfoOpen, setItemInfoOpen] = React.useState(false);
  const [meterAddOpen, setMeterAddOpen] = React.useState(false);
  const [metersHidden, setMetersHidden] = React.useState(
    () => !!getSettings().metersHidden,
  );
  const [phoneHomePage, setPhoneHomePage] = React.useState(
    () => readStoredPhoneHomePage(),
  );
  const [phoneHomeScreens, setPhoneHomeScreensState] = React.useState(
    (): PhoneHomeScreen[] => {
      const raw = getSettings().phoneHomeScreens;
      return raw && raw.length
        ? normalizePhoneHomeScreens(raw)
        : defaultPhoneHomeScreens();
    },
  );
  const setPhoneHomeScreens = (screens: PhoneHomeScreen[]) => {
    const next = normalizePhoneHomeScreens(screens);
    setPhoneHomeScreensState(next);
    patchSettings({ phoneHomeScreens: next });
  };
  const phoneHomeScreen =
    viewportProfile === "phone"
      ? activePhoneHomeScreen(phoneHomeScreens, phoneHomePage)
      : null;
  const [setupWizardOpen, setSetupWizardOpen] = React.useState(
    () => !getSettings().setupWizardDone,
  );
  // Auto-open when there are unseen releases, but always show the full
  // CHANGELOG in the version nav (not only the unseen slice — that looked
  // like older entries had been deleted).
  const [whatsNewEntries, setWhatsNewEntries] = React.useState(() => {
    const s = getSettings();
    if (!s.setupWizardDone) return [];
    if (!hasUnseenChangelog(s.changelogSeenId)) return [];
    return CHANGELOG;
  });
  const [whatsNewBrowseAll, setWhatsNewBrowseAll] = React.useState(false);
  const [serverNotesMode, setServerNotesMode] = React.useState(
    null as UpdateNotesOpenMode | null,
  );
  const [introStep, setIntroStep] = React.useState(() => readIntroStep());
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [settingsWindowPos, setSettingsWindowPos] =
    React.useState(readSettingsPanelPos);

  const setIntroStepPersist = (step: number) => {
    setIntroStep(step);
    writeIntroStep(step);
  };

  const tourActiveRef = React.useRef(false);
  const dismissTourRef = React.useRef(() => {});
  const meterInstancesForTourRef = React.useRef(
    [] as Array<{ id: string; zIndex?: number }>,
  );
  const setMetersHiddenPersist = (hidden: boolean) => {
    // Spotlight hole is click-through — an accidental hide used to stick mid-tour.
    // Intentional Hide (control strip / tip) dismisses the tour first, then applies.
    if (hidden && tourActiveRef.current) {
      dismissTourRef.current();
    }
    setMetersHidden(hidden);
    patchSettings({ metersHidden: hidden });
  };
  const setSettingsWindowPosPersist = (pos: PanelPos) => {
    setSettingsWindowPos(pos);
    writeSettingsPanelPos(pos);
  };
  const openSettingsChangelog = () => {
    setWhatsNewBrowseAll(true);
    setWhatsNewEntries(CHANGELOG);
  };
  const openServerUpdateNotes = (mode: UpdateNotesOpenMode = "all") => {
    setSettingsOpen(false);
    setServerNotesMode(mode);
  };

  React.useEffect(() => {
    return subscribeUpdateNotesOpen((payload) => {
      if (payload.mode === "all") {
        setServerNotesMode("all");
        return;
      }
      // Welcome path: only auto-open when this deploy hasn't been dismissed.
      const deploy = readLastDeploy();
      const seen = getSettings().serverUpdateNotesSeenDeploy;
      if (deploy && seen === deploy) return;
      setServerNotesMode("latest");
    });
  }, []);

  // Welcome often lands before ECU mounts; still surface unseen deploys.
  React.useEffect(() => {
    if (!getSettings().setupWizardDone) return;
    const deploy = readLastDeploy();
    if (!deploy) return;
    if (getSettings().serverUpdateNotesSeenDeploy === deploy) return;
    setServerNotesMode((prev: UpdateNotesOpenMode | null) => prev || "latest");
  }, []);

  const guidedTours = useCommGuidedTours({
    layoutEdit,
    setLayoutEdit,
    metersHidden,
    setMetersHidden: setMetersHiddenPersist,
    meterAddOpen,
    setMeterAddOpen,
    setVisible,
    getPanelVisible: visible,
    // Notes modal is deferred while a tour is active (see render below), so do
    // not treat a pending serverNotesMode as blocked mid-tour — otherwise the
    // bag spotlight hole lands on the update backdrop and the chip is dead.
    toursBlocked:
      setupWizardOpen ||
      whatsNewEntries.length > 0 ||
      (serverNotesMode != null && !tourActiveRef.current),

    setSetupWizardOpen,
    closeSettings: () => setSettingsOpen(false),
    isObserving:
      (snap.observingId != null && snap.observingId !== "") || !!snap.observing,
    bagOpen,
    commandOpen: visible("command"),
    itemInfoOpen,
    getMeterInstances: () => meterInstancesForTourRef.current,
  });

  const {
    startIntroTour,
    replayTour,
    resetTour,
    toggleLayoutEdit,
    tourOverlay,
    tourActive,
    dismissActiveTour,
    tourFocusMeterId,
    setTourFocusMeterId,
  } = guidedTours;
  tourActiveRef.current = tourActive;
  dismissTourRef.current = dismissActiveTour;

  const meters = useCommMeterInstances({
    onMeterAdded: setTourFocusMeterId,
  });
  meterInstancesForTourRef.current = meters.meterInstances;

  const windowActions = useCommWindowActions({
    layout,
    setLayout,
    meters: meters.meterInstances,
    setMeters: meters.setMeterInstances,
    viewportProfile,
    applyBagPos: applyBagLayoutPos,
  });

  const closedWindows: Array<{ id: string; label: string }> = [];
  const hudIds = Object.keys(PANEL_LABELS) as PanelId[];
  for (let i = 0; i < hudIds.length; i++) {
    const id = hudIds[i];
    if (!canCloseWindow(id)) continue;
    if (visible(id)) continue;
    closedWindows.push({ id, label: PANEL_LABELS[id] || id });
  }
  for (let i = 0; i < meters.closedMeters.length; i++) {
    const m = meters.closedMeters[i];
    closedWindows.push({ id: m.id, label: m.label || m.id });
  }

  const reopenWindow = (id: string) => {
    if (canCloseWindow(id)) {
      setVisible(id as PanelId, true);
      return;
    }
    meters.reopenClosedMeter(id);
  };

  React.useEffect(() => {
    updateFarmContext(snap.entities);
    updateMeterContext(snap.entities);
  }, [snap.entities]);

  React.useEffect(() => {
    updateCommKeyboardHandlers({
      clearPaperdoll: () => {
        if (!selectedEntity && !focusUnitId) return false;
        closePaperdoll();
        return true;
      },
      toggleObservedPaperdoll: () => {
        const id = getObservingId();
        if (!id) return false;
        if (selectedEntity === id) {
          closePaperdoll();
          return true;
        }
        setSelectedEntity(id);
        return true;
      },
      toggleLayoutEdit,
      exitLayoutEdit: () => {
        let wasOn = false;
        setLayoutEdit((v: boolean) => {
          wasOn = v;
          return false;
        });
        return wasOn;
      },
    });
    return () => updateCommKeyboardHandlers({});
  }, [
    selectedEntity,
    focusUnitId,
    closePaperdoll,
    setSelectedEntity,
    toggleLayoutEdit,
  ]);

  React.useEffect(() => {
    info.setLayoutEditing(layoutEdit);
    return () => info.setLayoutEditing(false);
  }, [layoutEdit]);

  const commandOpenRef = React.useRef(false);
  commandOpenRef.current = visible("command");

  const windowActionsRef = React.useRef(windowActions);
  windowActionsRef.current = windowActions;

  React.useEffect(() => {
    return subscribeCommanderOpen((payload) => {
      const hasDraft = typeof payload.draft === "string";
      if (hasDraft) {
        setCommandSeed(payload.draft as string);
        setCommandOpenSeq((n: number) => n + 1);
        setVisible("command", true);
        windowActionsRef.current.raiseWindow("command");
        return;
      }
      // Only toggle-close when the shell is actually on screen — stuck
      // panelVisible=true with no DOM used to make chrome clicks no-op.
      if (commandOpenRef.current && panelActuallyOpen("command")) {
        setVisible("command", false);
        return;
      }
      setCommandSeed(null);
      setCommandOpenSeq((n: number) => n + 1);
      ensurePanelShellOpen(
        "command",
        commandOpenRef.current,
        setVisible,
        () => windowActionsRef.current.raiseWindow("command"),
      );
    });
  }, [setVisible]);

  const chatOpenRef = React.useRef(false);
  const chatVisible = visible("chat");
  chatOpenRef.current = chatVisible;

  React.useEffect(() => {
    setChatPanelOpen(chatVisible);
  }, [chatVisible]);

  React.useEffect(() => {
    return subscribeChatOpen((payload) => {
      const hasPrefill =
        typeof payload.draft === "string" ||
        typeof payload.whisperTo === "string";
      if (
        payload.toggle &&
        chatOpenRef.current &&
        !hasPrefill &&
        panelActuallyOpen("chat")
      ) {
        setVisible("chat", false);
        return;
      }
      if (typeof payload.draft === "string") setChatSeed(payload.draft);
      else setChatSeed(null);
      if (typeof payload.whisperTo === "string") {
        setChatWhisperTo(payload.whisperTo);
      } else {
        setChatWhisperTo(null);
      }
      setChatOpenSeq((n: number) => n + 1);
      ensurePanelShellOpen(
        "chat",
        chatOpenRef.current,
        setVisible,
        () => windowActionsRef.current.raiseWindow("chat"),
      );
    });
  }, [setVisible]);

  const mailVisible = visible("mail");
  React.useEffect(() => {
    setMailPanelOpen(mailVisible);
  }, [mailVisible]);

  const mailOpenRef = React.useRef(false);
  mailOpenRef.current = mailVisible;

  React.useEffect(() => {
    return subscribeMailOpen((payload) => {
      const wantsCompose = !!(
        payload.compose ||
        payload.attach ||
        payload.draft
      );
      if (
        payload.toggle &&
        !wantsCompose &&
        !payload.focusNewestUnread &&
        mailOpenRef.current &&
        panelActuallyOpen("mail")
      ) {
        setVisible("mail", false);
        return;
      }
      ensurePanelShellOpen(
        "mail",
        mailOpenRef.current,
        setVisible,
        () => windowActionsRef.current.raiseWindow("mail"),
      );
      if (payload.focusNewestUnread) {
        void openNewestUnread();
        return;
      }
      if (payload.attach) {
        queueMailAttach(payload.attach);
      } else if (wantsCompose) {
        openCompose(payload.draft || {});
      }
    });
  }, [setVisible]);

  const marketVisible = visible("market");
  React.useEffect(() => {
    setMarketPanelOpen(marketVisible);
  }, [marketVisible]);

  const marketOpenRef = React.useRef(false);
  marketOpenRef.current = marketVisible;

  React.useEffect(() => {
    return subscribeMarketOpen((payload) => {
      if (
        payload.toggle &&
        marketOpenRef.current &&
        !payload.merchantName &&
        panelActuallyOpen("market")
      ) {
        setVisible("market", false);
        return;
      }
      if (payload.merchantName) {
        setMarketMerchant(String(payload.merchantName));
      }
      if (payload.desk === "buy" || payload.desk === "sell") {
        setMarketDesk(payload.desk);
      }
      setMarketOpenSeq((n: number) => n + 1);
      ensurePanelShellOpen(
        "market",
        marketOpenRef.current,
        setVisible,
        () => windowActionsRef.current.raiseWindow("market"),
      );
    });
  }, [setVisible]);

  const bankVisible = visible("bank");
  React.useEffect(() => {
    setBankPanelOpen(bankVisible);
  }, [bankVisible]);

  const bankOpenRef = React.useRef(false);
  bankOpenRef.current = bankVisible;

  React.useEffect(() => {
    return subscribeBankOpen((payload) => {
      if (payload.toggle && bankOpenRef.current && panelActuallyOpen("bank")) {
        setVisible("bank", false);
        return;
      }
      ensurePanelShellOpen(
        "bank",
        bankOpenRef.current,
        setVisible,
        () => windowActionsRef.current.raiseWindow("bank"),
      );
    });
  }, [setVisible]);

  React.useEffect(() => {
    const root = document.getElementById("comm-ui");
    if (!root) return;
    root.setAttribute("data-viewport", viewportProfile);
    root.classList.toggle("comm-ui-touch", isTouchishProfile(viewportProfile));
    root.classList.toggle("ecu-phone-home", viewportProfile === "phone");
    root.classList.toggle("ecu-phone-layout-edit", !!layoutEdit);
    // Phone→desktop: dock unmount cleanup can race; force-clear cover/chrome.
    if (viewportProfile !== "phone") {
      clearPhoneDockChrome();
    }
    return () => {
      root.classList.remove("ecu-phone-home");
      root.classList.remove("ecu-phone-layout-edit");
    };
  }, [viewportProfile, layoutEdit]);

  // Panels read the theme while rendering, so a change only needs a render.
  const [, themeBump] = React.useState(0);
  React.useEffect(() => {
    const onSettings = (ev: Event) => {
      const patch = (ev as CustomEvent).detail || {};
      if (patch.theme != null || patch.unitFramePortraits != null) {
        themeBump((n: number) => n + 1);
      }
    };
    window.addEventListener("ecu:settings", onSettings);
    return () => window.removeEventListener("ecu:settings", onSettings);
  }, []);

  const [layoutGuideActive, setLayoutGuideActive] = React.useState(() =>
    isLayoutGuideActive(),
  );
  React.useEffect(
    () =>
      subscribeLayoutGuide(() => {
        setLayoutGuideActive(isLayoutGuideActive());
      }),
    [],
  );
  React.useEffect(() => {
    return () => {
      resetLayoutGuide();
    };
  }, []);

  const combat = combatSignals(snap.entities);

  useContextualTourTriggers({
    selectedEntity,
    buffInfoOpen,
    meterCount: meters.meterInstances.length,
    entities: snap.entities,
    meterInstances: meters.meterInstances,
    marketOpen: marketVisible,
    bankOpen: bankVisible,
    onMetersTourFocus: setTourFocusMeterId,
  });

  const meterIdKey = (() => {
    const parts: string[] = [];
    for (let i = 0; i < meters.meterInstances.length; i++) {
      parts.push(meters.meterInstances[i].id);
    }
    parts.push("|");
    for (let i = 0; i < meters.closedMeters.length; i++) {
      parts.push(meters.closedMeters[i].id);
    }
    return parts.join(",");
  })();
  const windowNumberById = React.useMemo(() => {
    const ids: string[] = PANEL_IDS.slice();
    for (let i = 0; i < meters.meterInstances.length; i++) {
      ids.push(meters.meterInstances[i].id);
    }
    for (let i = 0; i < meters.closedMeters.length; i++) {
      ids.push(meters.closedMeters[i].id);
    }
    return ensureWindowNumbers(ids);
    // meterIdKey tracks instance id set; closed + open meters share the pool.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meterIdKey]);

  const panelDeps = {
    snap,
    layoutEdit,
    layout,
    meterInstances: meters.meterInstances,
    getGraphState: windowActions.graphState,
    viewportProfile,
    phoneHomeScreen,
    visible,
    opacityFor,
    onMove: (id: PanelId, pos: any) => windowActions.moveWindow(id, pos),
    onMoveEnd: (id: PanelId, _pos: any, opts?: PanelGroupDragOpts) =>
      windowActions.snapAfterMove(id, opts),
    onResizeFrame: (id: PanelId, size: { w: number; h: number }) => {
      windowActions.resizeWindowFrame(id, {
        frameW: size.w,
        frameH: size.h,
      });
    },
    onAutoSizeChange: (id, autoSize, size) =>
      windowActions.setWindowAutoSize(id, autoSize, size),
    onPanelDragStart: (id: PanelId) => windowActions.onDragStart(id),
    onPanelDragMove: (id: PanelId, opts?: PanelGroupDragOpts) =>
      windowActions.onDragMove(id, opts),
    ungroupPanel: (id: PanelId) => windowActions.ungroupWindow(id),
    panelSnapDragId: windowActions.snapDragId,
    panelSnapPeerId: windowActions.snapPeerId,
    panelFrontZ: windowActions.hudZs,
    onActivatePanel: (id: PanelId) => windowActions.raiseWindow(id),
    windowNumberById,
    // Window ids paint on SnapGuideLine overlay (above panel stack).
    showWindowIds: false,
    onWindowScale: (id: string, scale: number) =>
      windowActions.setWindowScale(id, scale),
    panelIsLocked,
    setPanelLocked,
    altHeld,
    closedWindows,
    onReopenWindow: reopenWindow,
    setVisible,
    setOpacity,
    selectedEntity,
    setSelectedEntity,
    closePaperdoll,
    focusUnitId,
    combat,
    commandSeed,
    commandOpenSeq,
    chatSeed,
    chatWhisperTo,
    chatOpenSeq,
    marketMerchant,
    marketDesk,
    marketOpenSeq,
    bagOpen,
    bagRefreshing,
    buffInfoOpen,
    setBuffInfoOpen,
    itemInfoOpen,
    setItemInfoOpen,
  };

  const meterPanels = buildCommMeterPanels({
    snap,
    meterInstances: meters.meterInstances,
    layoutEdit,
    metersHidden,
    phoneHomeScreen,
    altHeld,
    snapDragId: windowActions.snapDragId,
    snapPeerId: windowActions.snapPeerId,
    // Window ids paint on SnapGuideLine overlay (above panel stack).
    showWindowIds: false,
    windowNumberById,
    getGraphState: windowActions.graphState,
    viewportProfile,
    closedMeters: meters.closedMeters,
    closedWindows,
    meterIsLocked: meters.meterIsLocked,
    onMove: (id, pos) => windowActions.moveWindow(id, pos),
    onDragStart: (id) => windowActions.onDragStart(id),
    onDragMove: (id, opts) => windowActions.onDragMove(id, opts),
    onMoveEnd: (id, opts) => windowActions.snapAfterMove(id, opts),
    onActivate: (id) => windowActions.raiseWindow(id),
    onWindowScale: (id, scale) => windowActions.setWindowScale(id, scale),
    onResizeMeterFrame: (id, size, options) =>
      windowActions.resizeWindowFrame(id, size, options),
    patchMeter: meters.patchMeter,
    setMeterInstances: meters.setMeterInstances,
    setMetersHiddenPersist,
    reopenClosedMeter: meters.reopenClosedMeter,
    onReopenWindow: reopenWindow,
    focusInspector: meters.focusInspector,
    focusReport: meters.focusReport,
    duplicateMeter: meters.duplicateMeter,
    removeMeter: meters.removeMeter,
    closeMeterRuntime: meters.closeMeterRuntime,
    ungroupWindow: (id) => windowActions.ungroupWindow(id),
    windowHasSnap: (id) => commWindowHasSnap(windowActions.graphState(), id),
    setMeterAddOpen,
    onToolbarInteract: triggerMeterToolbarTour,
    tourActive,
    tourFocusMeterId,
  });

  return e(
    "div",
    {
      style: {
        position: "relative",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "hidden",
      },
    },
    layoutEdit || layoutGuideActive ? e(LayoutEditGrid) : null,

    layoutEdit
      ? e(LayoutEditChrome, {
          onReset: resetLayout,
          onDone: () => setLayoutEdit(false),
          viewportProfile,
          layoutProfileMode,
          onProfileMode: setLayoutProfileMode,
          exportLayouts,
          importLayouts,
          onMetersImported: (next) => meters.setMeterInstances(next),
          onApplyAllCurrent: () => meters.applyAllSegments("current"),
          onApplyAllTotal: () => meters.applyAllSegments("total"),
          onAddMeter: () => setMeterAddOpen(true),
          onResetMeters: () => meters.resetMetersFromSettings(),
        })
      : null,

    meterAddOpen
      ? e(CommMeterAddDialog, {
          onClose: () => setMeterAddOpen(false),
          onAddPreset: meters.addMeterFromPreset,
        })
      : null,

    ...renderCommPanels(panelDeps),

    ...meterPanels,

    // After panels so guide balls + window ids sit above the stack
    // (z-index LAYOUT_GUIDE_OVERLAY_Z; pointer-events: none).
    e(SnapGuideLine, {
      dragId: windowActions.snapDragId,
      snapPeerId: windowActions.snapPeerId,
      nearPeerId: windowActions.nearPeerId,
      showWindowIds: windowActions.showWindowIds,
      windowNumberById,
    }),

    setupWizardOpen
      ? e(CommModalPortal, null, e(CommUISetupWizard, {
          step: introStep,
          onStep: setIntroStepPersist,
          onDone: () => setSetupWizardOpen(false),
          onStartTour: () => startIntroTour(false),
        }))
      : null,

    !setupWizardOpen && !tourActive && whatsNewEntries.length > 0
      ? e(CommModalPortal, null, e(CommUIWhatsNew, {
          entries: whatsNewEntries,
          browseAll: whatsNewBrowseAll,
          onDone: () => {
            setWhatsNewEntries([]);
            setWhatsNewBrowseAll(false);
          },
        }))
      : null,

    // Defer update notes while the spotlight tour needs chrome clicks (bag, …).
    // Mode stays set so the modal returns after the tour ends.
    !setupWizardOpen &&
    !tourActive &&
    whatsNewEntries.length === 0 &&
    serverNotesMode
      ? e(CommModalPortal, null, e(CommUIUpdateNotes, {
          mode: serverNotesMode,
          onDone: () => setServerNotesMode(null),
        }))
      : null,

    settingsOpen
      ? e(SettingsPanel, {
          onClose: () => setSettingsOpen(false),
          visible,
          setVisible,
          setPanelPos,
          windowPos: settingsWindowPos,
          onMoveWindow: setSettingsWindowPosPersist,
          onReplayTour: replayTour,
          onResetTour: resetTour,
          onOpenChangelog: openSettingsChangelog,
          onOpenServerUpdateNotes: () => openServerUpdateNotes("all"),
          hudDensity,
          setHudDensity,
        })
      : null,

    viewportProfile === "phone" ? e(CameraJoystick, { key: "cam-stick" }) : null,

    viewportProfile === "phone"
      ? e(PhoneNavDock, {
          layoutEdit,
          toggleLayoutEdit,
          metersHidden,
          setMetersHiddenPersist,
          onAddMeter: () => setMeterAddOpen(true),
          settingsOpen,
          toggleSettings: () => setSettingsOpen((v: boolean) => !v),
          visible,
          setVisible,
          meterInstances: meters.meterInstances,
          closedMeters: meters.closedMeters,
          closeMeterRuntime: meters.closeMeterRuntime,
          reopenClosedMeter: meters.reopenClosedMeter,
          phoneHomePage,
          setPhoneHomePage,
          phoneHomeScreens,
          setPhoneHomeScreens,
          applyPhoneHudPreset,
        })
      : renderCommTogglesPanel(
          panelDeps,
          e(
            "div",
            {
              style: {
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                pointerEvents: "none",
              },
            },
            e(CommControlStrip, {
              layoutEdit,
              toggleLayoutEdit,
              metersHidden,
              setMetersHiddenPersist,
              onAddMeter: () => setMeterAddOpen(true),
              onOpenSettings: () => setSettingsOpen(true),
              viewportProfile,
            }),
          ),
        ),

    tourOverlay,
  );
}
