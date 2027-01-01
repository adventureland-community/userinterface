/** A canvas takes no colours from CSS, so charts read the theme's variables here. */
export function chartSkin(canvas: HTMLCanvasElement): {
  background: string;
  fontFamily: string;
} {
  const css = getComputedStyle(canvas);
  const font = css.getPropertyValue("--ecu-theme-font").trim();
  return {
    background: css.getPropertyValue("--ecu-chart-bg").trim() || "#111",
    fontFamily: (font ? font + ", " : "") + "sans-serif",
  };
}
