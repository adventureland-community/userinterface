import { e, getReact } from "../../../host/react";
import { getSettings, patchSettings } from "../../../lib/settings";
import { DEFAULT_THEME_FONT, GAME_FONT } from "../../../themes/const/theme";
import {
  canListFonts,
  isFontAccessGranted,
  listInstalledFonts,
} from "../../../themes/helpers/installedFonts";

const HELP = `Empty uses ${DEFAULT_THEME_FONT}; "${GAME_FONT}" is the game's own font.`;

function saveFont(ev: { target: { value: string } }): void {
  patchSettings({ themeFont: ev.target.value });
}

/** A list of the device's fonts; a text field until the browser hands that list over. */
export function ThemeFontRow(): any {
  const React = getReact();
  const [fonts, setFonts] = React.useState([] as string[]);
  const [failed, setFailed] = React.useState(false);

  const load = () =>
    listInstalledFonts().then(
      (list) => {
        setFonts(list);
        setFailed(!list.length);
      },
      () => setFailed(true),
    );
  React.useEffect(() => {
    isFontAccessGranted().then(
      (granted) => (granted ? load() : undefined),
      () => undefined,
    );
  }, []);

  const saved = getSettings().themeFont;
  // Typed by hand, or saved on another device.
  const isUnlisted = !!saved && saved !== GAME_FONT && !fonts.includes(saved);
  const families = isUnlisted ? [saved, ...fonts] : fonts;
  const help = failed
    ? "The browser did not share its fonts. Allow font access for this site, or type a name."
    : fonts.length
      ? `${fonts.length} fonts on this device, each drawn in itself.`
      : `Name of a font installed on this device. ${HELP}`;

  return e(
    "div",
    { className: "ecu-settings-row" },
    e(
      "div",
      { className: "ecu-settings-row-copy" },
      e("span", { className: "ecu-settings-row-label" }, "Theme font"),
      e("span", { className: "ecu-settings-help" }, help),
    ),
    fonts.length
      ? e(
          "select",
          {
            "aria-label": "Theme font",
            defaultValue: saved,
            onChange: saveFont,
            style: { width: 260 },
          },
          e("option", { value: "" }, `Default (${DEFAULT_THEME_FONT})`),
          e("option", { value: GAME_FONT }, "Game pixel font"),
          ...families.map((family) =>
            e(
              "option",
              {
                key: family,
                value: family,
                style: { fontFamily: `"${family}", sans-serif` },
              },
              family,
            ),
          ),
        )
      : e(
          "div",
          { className: "ecu-settings-row-actions" },
          e("input", {
            type: "text",
            "aria-label": "Theme font",
            maxLength: 64,
            placeholder: DEFAULT_THEME_FONT,
            // Uncontrolled: the saved name is trimmed, which would eat a typed space.
            defaultValue: saved,
            onChange: saveFont,
          }),
          canListFonts()
            ? e(
                "button",
                {
                  type: "button",
                  className: "ecu-settings-reset",
                  onClick: load,
                },
                "List fonts",
              )
            : null,
        ),
  );
}
