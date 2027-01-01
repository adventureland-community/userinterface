import { normalizeThemeFont } from '../const/theme';

type TFontWindow = Window & { queryLocalFonts?: () => Promise<{ family: string }[]> };

/** Only Chromium on a computer can list fonts */
export const canListFonts = () =>
  typeof (window as TFontWindow).queryLocalFonts === 'function';

/** Whether the list comes without a permission prompt */
export const isFontAccessGranted = async () => {
  if (!canListFonts()) return false;
  const status = await navigator.permissions.query({ name: 'local-fonts' as PermissionName });
  return status.state === 'granted';
};

/** Every font family on this device; the first call asks for permission, and needs a click */
export const listInstalledFonts = async () => {
  const fonts = await (window as TFontWindow).queryLocalFonts!();
  return (
    [...new Set(fonts.map((font) => font.family))]
      // a name the setting would change could not be applied
      .filter((family) => normalizeThemeFont(family) === family)
      .sort((a, b) => a.localeCompare(b))
  );
};
