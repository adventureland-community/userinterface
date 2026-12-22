import { getEntitiesList } from "./host/al";
import { getReact, getReactDOM, e } from "./host/react";
import { ensureReact } from "./host/ensureReact";
import {
  snapshotUiCoarseHash,
  snapshotUiKey,
  startTick,
  type GameSnapshot,
} from "./tick";
import { startSocketHub } from "./sockets/hub";
import { startInstanceTracker } from "./instance/tracker";
import { startMeterEngine, updateMeterContext } from "./meters/meterEngine";
import { isMeterInCombat } from "./meters/meterSession";
import {
  installFarmPreviewSeedHook,
  startFarmSession,
  updateFarmContext,
} from "./kpi/farmSession";
import { installCommanderHook } from "./host/commander";
import { installUpdateNotesHooks } from "./host/updateNotes";
import { installCommChrome } from "./host/commChrome";
import { installTheme } from "./host/theme";
import { ensureDialogHost } from "./host/dialogHost";
import { installInventoryFix } from "./host/inventory";
import { installPageTitle } from "./host/pageTitle";
import { installDisconnectOverlay } from "./host/disconnectOverlay";
import { installMailUnreadWatch, subscribeMailToast } from "./host/mail";
import { installComposeBagHighlight } from "./ui/bag/composeBagHighlight";
import { showCommToast } from "./host/commToast";
import { installStockHubChatTakeover } from "./host/chat/stockHubTakeover";
import { ensureMailCss } from "./ui/frames/mail/mailCss";
import { publishEcuBuildInfo } from "./buildMeta";
import { CommUI } from "./ui/frames/CommUI";
import { startWorldOverlay } from "./viz/startWorldOverlay";
import { installCameraPan } from "./host/cameraPan";
import { installNameplateSharpness } from "./host/nameplateSharpness";
import { installWorldZoom } from "./host/worldZoom";
import { installGameFpsCap } from "./host/gameFpsCap";
import { installGameRenderScale } from "./host/gameRenderScale";
import { installEmoteFxMute } from "./host/emoteFxMute";
import { installCombatText } from "./host/combatText";
import { seedPhoneOverlayFixtures } from "./debug/phoneOverlayFixtures";

publishEcuBuildInfo();

const POPUP_CSS = `
/* Popup container */
.popup {
  position: relative;
  display: inline;
  cursor: pointer;
}

/* The actual popup (appears on top) */
.popup .popuptext {
  visibility: hidden;
  width: 160px;
  background-color: #555;
  color: #fff;
  text-align: center;
  border-radius: 6px;
  padding: 8px 0;
  position: absolute;
  z-index: 1;
  bottom: 125%;
  left: 50%;
  margin-left: -80px;
}

/* Popup arrow */
.popup .popuptext::after {
  content: "";
  position: absolute;
  top: 100%;
  left: 50%;
  margin-left: -5px;
  border-width: 5px;
  border-style: solid;
  border-color: #555 transparent transparent transparent;
}

/* Toggle this class when clicking on the popup container (hide and show the popup) */
.popup .show {
  visibility: visible;
  -webkit-animation: fadeIn 1s;
  animation: fadeIn 1s
}

/* Add animation (fade in the popup) */
@-webkit-keyframes fadeIn {
  from {opacity: 0;}
  to {opacity: 1;}
}

@keyframes fadeIn {
  from {opacity: 0;}
  to {opacity:1 ;}
}
`;

const PROGRESS_CSS = `
progress.comm-ui-hp-bar {
  border-radius: 0;
  height: 1em;
}
progress.comm-ui-hp-bar::-webkit-progress-bar {
  background-color: gray;
}
progress.comm-ui-hp-bar::-webkit-progress-value {
  background-color: red;
}
progress.comm-ui-mp-bar {
  border-radius: 0;
  height: 1em;
}
progress.comm-ui-mp-bar::-webkit-progress-bar {
  background-color: gray;
}
progress.comm-ui-mp-bar::-webkit-progress-value {
  background-color: blue;
}

/* Defeat Adventure Land global pixel-font thickening inside our overlay.
 * Form controls must inherit — UA styles otherwise swap in a system font. */
#comm-ui, #comm-ui * {
  text-shadow: none !important;
  font-weight: normal !important;
}
#comm-ui button,
#comm-ui input,
#comm-ui select,
#comm-ui textarea {
  font-family: inherit;
}

/* HP phase marks — wide hit pad, thin tick; Comm cooltip (not native title) */
.comm-hp-threshold {
  pointer-events: auto;
}
`;

function injectCss(id: string, css: string): void {
  if (document.querySelector(`#${id}`)) return;
  const style = document.createElement("style");
  style.id = id;
  style.innerText = css;
  (document.head || document.documentElement).append(style);
}

/** Userscript / early head inject can finish React before <body> exists. */
function whenBodyReady(fn: () => void): void {
  if (document.body) {
    fn();
    return;
  }
  let done = false;
  const finish = () => {
    if (done || !document.body) return;
    done = true;
    window.clearInterval(poll);
    document.removeEventListener("DOMContentLoaded", finish);
    fn();
  };
  document.addEventListener("DOMContentLoaded", finish);
  const poll = window.setInterval(finish, 16);
  window.setTimeout(() => {
    window.clearInterval(poll);
    document.removeEventListener("DOMContentLoaded", finish);
  }, 15000);
}

function Root(): any {
  const React = getReact();
  const [snap, setSnap] = React.useState(null as GameSnapshot | null);

  React.useEffect(() => {
    let lastCoarse = NaN;
    let lastKey = "";
    const stopTick = startTick((s) => {
      updateMeterContext(s.entities);
      updateFarmContext(s.entities);
      const combat = isMeterInCombat() ? 1 : 0;
      // Cheap numeric gate — skip full HUD string when roster HP/ids idle.
      const coarse = snapshotUiCoarseHash(s) * 2 + combat;
      if (coarse === lastCoarse) return;
      const key = `${snapshotUiKey(s)}|${combat}`;
      lastCoarse = coarse;
      if (key === lastKey) return;
      lastKey = key;
      setSnap(s);
    });
    // tick.ts skips UI snapshots while document.hidden; keep farm/meter
    // context fed in background tabs without triggering React renders.
    const bgId = window.setInterval(() => {
      if (typeof document === "undefined" || !document.hidden) return;
      const ents = getEntitiesList();
      updateMeterContext(ents);
      updateFarmContext(ents);
    }, 1000);
    return () => {
      stopTick();
      window.clearInterval(bgId);
    };
  }, []);

  if (!snap) return null;
  return e(CommUI, { snap });
}

function onLoad(): void {
  injectCss("comm-copy-popup-css", POPUP_CSS);
  injectCss("comm-ui-css", PROGRESS_CSS);

  // Stock /comm chrome + inventory — prefer in-game / observe-hud patterns.
  ensureDialogHost();
  installTheme();
  installCommChrome();
  installInventoryFix();
  installDisconnectOverlay();
  installPageTitle();
  installCommanderHook();
  installUpdateNotesHooks();
  ensureMailCss();
  installMailUnreadWatch();
  installComposeBagHighlight();
  subscribeMailToast((message) => showCommToast(message));
  // Hide stock Hub #comm-chat and route CHAT / toggle_comm_chat → ECU Chat.
  installStockHubChatTakeover();
  startSocketHub();
  startInstanceTracker();
  startMeterEngine();
  startFarmSession();
  startWorldOverlay();
  installWorldZoom();
  installNameplateSharpness();
  installCameraPan();
  installGameFpsCap();
  installGameRenderScale();
  installEmoteFxMute();
  installCombatText();
  seedPhoneOverlayFixtures();
  installFarmPreviewSeedHook();

  let domContainer = document.querySelector("#comm-ui") as HTMLElement | null;
  if (!domContainer) {
    domContainer = document.createElement("div");
    domContainer.id = "comm-ui";
    document.body.append(domContainer);
  }
  // Above /comm #bottom (201), phone-dock #bottom (230), and the free-floating
  // bag host (210). Empty overlay stays pointer-events:none so map + chrome
  // still receive hits through transparent areas.
  // Pin to the viewport — fixed without top/left uses the static position, so
  // on tall /comm pages #comm-ui sat below the fold and absolute Bag/Mail/
  // Market panels were invisible until phone sheet CSS forced top/left.
  domContainer.style.zIndex = "260";
  domContainer.style.position = "fixed";
  domContainer.style.top = "0";
  domContainer.style.left = "0";
  domContainer.style.width = "100%";
  domContainer.style.height = "100%";
  domContainer.style.pointerEvents = "none";

  const ReactDOM = getReactDOM();
  const root = ReactDOM.createRoot(domContainer);
  root.render(e(Root));
}

(function bootstrap() {
  "use strict";
  ensureReact(() => whenBodyReady(onLoad));
})();
