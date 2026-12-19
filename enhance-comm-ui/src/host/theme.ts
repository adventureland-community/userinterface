/** Puts the chosen theme on the page: its CSS, its font, and the non-React character strip. */
import { getSettings } from "../lib/settings";
import { THEMES, activeTheme } from "../themes";
import { themeFontWeight } from "../themes/helpers/themeFontWeight";
import { rebuildCharactersHud } from "./commChrome/characterChips";
import { bustNameTagCaches } from "./nameplateSharpness";

function applyTheme(): void {
  const root = document.documentElement;
  const font = getSettings().themeFont;
  const theme = activeTheme();
  root.setAttribute("data-ecu-theme", theme.id);
  root.style.setProperty("--ecu-theme-font-weight", themeFontWeight());
  const themed = !!font && theme.id !== "ecu";
  root.classList.toggle("ecu-theme-font", themed);
  if (themed) root.style.setProperty("--ecu-theme-font", `"${font}"`);
  else root.style.removeProperty("--ecu-theme-font");
}

const FONT_CSS = `
html.ecu-theme-font #comm-ui,
html.ecu-theme-font .ecu-chrome-stack,
html.ecu-theme-font .ecu-cooltip {
  font-family: var(--ecu-theme-font), pixel, sans-serif !important;
}
`;

export function installTheme(): void {
  const style = document.createElement("style");
  style.id = "ecu-theme-css";
  style.textContent =
    THEMES.map((theme) => theme.styles || "").join("\n") + FONT_CSS;
  document.head.append(style);
  applyTheme();
  window.addEventListener("ecu:settings", (ev) => {
    const patch = (ev as CustomEvent).detail || {};
    if (patch.theme == null && patch.themeFont == null) return;
    applyTheme();
    rebuildCharactersHud();
    bustNameTagCaches();
  });
}
