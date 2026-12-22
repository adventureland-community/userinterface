/** Puts the chosen theme on the page: its CSS, its font, and the non-React character strip. */
import { THEMES, activeTheme } from "../themes";
import type { TTheme } from "../themes/types";
import { themeFont } from "../themes/helpers/themeFont";
import { themeFontWeight } from "../themes/helpers/themeFontWeight";
import { rebuildCharactersHud } from "./commChrome/characterChips";
import { bustNameTagCaches } from "./nameplateSharpness";

function tokenCssFor(theme: TTheme): string {
  if (!theme.tokens) return "";
  const decls = Object.entries(theme.tokens)
    .filter(([, value]) => typeof value === "string" && value.length > 0)
    .map(([key, value]) => {
      const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      return `  --ecu-theme-${kebab}: ${value};`;
    });
  if (!decls.length) return "";
  return `html[data-ecu-theme="${theme.id}"] {\n${decls.join("\n")}\n}`;
}

function applyTheme(): void {
  const root = document.documentElement;
  const theme = activeTheme();
  root.setAttribute("data-ecu-theme", theme.id);
  root.style.setProperty("--ecu-theme-font-weight", themeFontWeight());
  const themed = theme.id !== "ecu";
  root.classList.toggle("ecu-theme-font", themed);
  if (themed) root.style.setProperty("--ecu-theme-font", `"${themeFont()}"`);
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
    THEMES.map((theme) => [tokenCssFor(theme), theme.styles || ""].filter(Boolean).join("\n")).join(
      "\n",
    ) + FONT_CSS;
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
