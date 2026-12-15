/**
 * First-time guidance dialog for the cooperative `globalThis.__ecuPaused` toggle.
 * Explains how to respect the flag in bot code (official client & caracAL)
 * with a copyable snippet and a "Don't show again" option.
 */

import { setPauseGuideDismissed } from "../../host/codePauseCommand";

const SNIPPET = "if (globalThis.__ecuPaused) return;";

let cssInjected = false;

function ensureCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement("style");
  style.id = "ecu-pause-guide-css";
  style.textContent = `
.ecu-pg-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483006;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}
.ecu-pg {
  width: min(440px, 94vw);
  background: #121318;
  border: 2px solid #5a5d66;
  border-radius: 6px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.88);
  padding: 16px;
  color: #f0f1f4;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
}
.ecu-pg__title {
  font-size: 15px;
  font-weight: 600;
  color: #f5de8a;
}
.ecu-pg__body {
  color: #c8cdd8;
  margin: 0;
}
.ecu-pg__codeRow {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #0c0d11;
  border: 1px solid #323644;
  border-radius: 4px;
  padding: 8px 10px;
}
.ecu-pg__code {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: #9ee0b4;
  overflow-x: auto;
  white-space: nowrap;
}
.ecu-pg__copy {
  flex-shrink: 0;
  min-height: 28px;
  padding: 4px 10px;
  background: #1e212a;
  border: 1px solid #484d5c;
  border-radius: 4px;
  color: #e6e8ee;
  font-size: 12px;
  cursor: pointer;
}
.ecu-pg__copy:hover {
  background: #282c38;
}
.ecu-pg__check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #b8c0d0;
  cursor: pointer;
  user-select: none;
}
.ecu-pg__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px solid #2b2e36;
}
.ecu-pg__btn {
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
.ecu-pg__btn.is-primary {
  border-color: #a88934;
  background: #2b2412;
  color: #f5de8a;
}
@media (max-width: 640px) {
  .ecu-pg-backdrop {
    align-items: flex-end;
    justify-content: stretch;
  }
  .ecu-pg {
    width: 100vw;
    max-width: 100vw;
    border-left-width: 0;
    border-right-width: 0;
    border-bottom-width: 0;
    border-radius: 12px 12px 0 0;
    padding: 16px 14px calc(16px + env(safe-area-inset-bottom, 0px));
  }
  .ecu-pg__btn {
    min-height: 44px;
  }
}
`;
  document.head.appendChild(style);
}

export function showCodePauseGuideDialog(onConfirmPause: () => void): void {
  ensureCss();
  const backdrop = document.createElement("div");
  backdrop.className = "ecu-pg-backdrop";
  const panel = document.createElement("div");
  panel.className = "ecu-pg";
  backdrop.appendChild(panel);

  const close = () => {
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

  const title = document.createElement("div");
  title.className = "ecu-pg__title";
  title.textContent = "Pause bot code (globalThis.__ecuPaused)";

  const body = document.createElement("p");
  body.className = "ecu-pg__body";
  body.textContent =
    "Neither the official client nor caracAL has a native code pause. ECU toggles globalThis.__ecuPaused (true / false) on the observed character — add this line to the top of your bot's main loop(s) to respect it:";

  const codeRow = document.createElement("div");
  codeRow.className = "ecu-pg__codeRow";
  const codeEl = document.createElement("code");
  codeEl.className = "ecu-pg__code";
  codeEl.textContent = SNIPPET;
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "ecu-pg__copy";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", () => {
    try {
      void navigator.clipboard.writeText(SNIPPET);
      copyBtn.textContent = "Copied!";
      window.setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    } catch {
      copyBtn.textContent = "Copy failed";
    }
  });
  codeRow.appendChild(codeEl);
  codeRow.appendChild(copyBtn);

  const checkLabel = document.createElement("label");
  checkLabel.className = "ecu-pg__check";
  const checkInput = document.createElement("input");
  checkInput.type = "checkbox";
  const checkSpan = document.createElement("span");
  checkSpan.textContent = "Don't show this again";
  checkLabel.appendChild(checkInput);
  checkLabel.appendChild(checkSpan);

  const actions = document.createElement("div");
  actions.className = "ecu-pg__actions";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "ecu-pg__btn";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", close);

  const okBtn = document.createElement("button");
  okBtn.type = "button";
  okBtn.className = "ecu-pg__btn is-primary";
  okBtn.textContent = "Pause now";
  okBtn.addEventListener("click", () => {
    if (checkInput.checked) setPauseGuideDismissed(true);
    onConfirmPause();
    close();
  });

  actions.appendChild(cancelBtn);
  actions.appendChild(okBtn);

  panel.appendChild(title);
  panel.appendChild(body);
  panel.appendChild(codeRow);
  panel.appendChild(checkLabel);
  panel.appendChild(actions);

  document.body.appendChild(backdrop);
}
