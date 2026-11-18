/**
 * Settings → Drawings → Emotes — Off / Own / On + skill icon + live preview.
 */

import { e } from "../../../host/react";
import { previewCosmeticEmote } from "../../../host/emoteFxMute";
import { GameIcon } from "../../chrome/GameIcon";
import {
  EMOTE_VIS_MODES,
  emoteFxSettingsMatchesQuery,
  emoteVisModeLabel,
  resolveEmoteVisMode,
  type EmoteFxPrefs,
  type EmoteVisMode,
} from "../../../lib/emoteFxPrefs";
import {
  getEmoteFxPrefs,
  listLiveEmoteFxCatalog,
  setEmoteVisMode,
  setGlobalEmoteVisMode,
} from "../../../lib/emoteFxSettings";
import {
  settingsSection,
  settingsSectionId,
} from "./settingsPaneChrome";

export function emoteFxSubsection() {
  return { id: settingsSectionId("Emotes"), label: "Emotes" };
}

export function countEmoteFxSettingsMatches(query: string): number {
  return emoteFxSettingsMatchesQuery(query);
}

function rowMatches(label: string, extra: string, query: string): boolean {
  if (!query) return true;
  return `${label} ${extra}`.toLowerCase().includes(query);
}

function visSeg(
  key: string,
  ariaLabel: string,
  value: EmoteVisMode,
  onPick: (mode: EmoteVisMode) => void,
): any {
  const buttons: any[] = [];
  for (let i = 0; i < EMOTE_VIS_MODES.length; i++) {
    const mode = EMOTE_VIS_MODES[i];
    buttons.push(
      e(
        "button",
        {
          key: mode,
          type: "button",
          className: value === mode ? "is-on" : undefined,
          "aria-pressed": value === mode ? "true" : "false",
          onClick: () => onPick(mode),
        },
        emoteVisModeLabel(mode),
      ),
    );
  }
  return e(
    "div",
    {
      key,
      className: "ecu-settings-seg",
      role: "group",
      "aria-label": ariaLabel,
    },
    ...buttons,
  );
}

export function renderEmoteFxSettingsSection(opts: {
  query: string;
  bump: () => void;
}): any[] {
  const prefs = getEmoteFxPrefs();
  const catalog = listLiveEmoteFxCatalog();
  const q = opts.query;
  const kids: any[] = [];

  const showGlobal = rowMatches(
    "Emote animations",
    "emote emotes cosmetic mute disable animation off own on visibility",
    q,
  );

  let anyEmote = !q;
  if (q) {
    for (let i = 0; i < catalog.length; i++) {
      const row = catalog[i];
      if (rowMatches(row.label, `${row.id} emote`, q)) {
        anyEmote = true;
        break;
      }
    }
  }

  if (!showGlobal && !anyEmote) return kids;

  kids.push(settingsSection("Emotes"));

  if (showGlobal) {
    kids.push(
      e(
        "div",
        { key: "emote-fx-global", className: "ecu-settings-row" },
        e(
          "div",
          { className: "ecu-settings-row-copy" },
          e(
            "span",
            { className: "ecu-settings-row-label" },
            "Emote animations",
          ),
          e(
            "span",
            { className: "ecu-settings-help" },
            "Viewer-only default. Off hides all; Own keeps watched/self; On shows everyone. Per-emote rows can override.",
          ),
        ),
        visSeg("emote-fx-global-seg", "Emote animations", prefs.mode, (mode) => {
          setGlobalEmoteVisMode(mode);
          opts.bump();
        }),
      ),
    );
  }

  for (let i = 0; i < catalog.length; i++) {
    const row = catalog[i];
    if (!rowMatches(row.label, `${row.id} emote`, q)) continue;
    const mode = resolveEmoteVisMode(prefs, row.id);
    const inherited = prefs.byId[row.id] == null;
    kids.push(
      e(
        "div",
        {
          key: `emote-fx-${row.id}`,
          className: "ecu-settings-row ecu-settings-emote-row",
        },
        e(
          "div",
          { className: "ecu-settings-emote-id" },
          e(GameIcon, {
            id: row.id,
            kind: "skill",
            skin: row.skin,
            size: 36,
            className: "ecu-settings-emote-icon",
            title: row.label,
            container: true,
          }),
          e(
            "div",
            { className: "ecu-settings-row-copy" },
            e(
              "span",
              { className: "ecu-settings-row-label" },
              row.label,
              inherited
                ? e(
                    "span",
                    { className: "ecu-settings-tag", "data-tag": "default" },
                    "default",
                  )
                : null,
            ),
            e(
              "span",
              { className: "ecu-settings-help" },
              `Skill id ${row.id}`,
            ),
          ),
        ),
        e(
          "div",
          { className: "ecu-settings-emote-actions" },
          e(
            "button",
            {
              type: "button",
              className: "ecu-settings-emote-preview",
              title: "Play on watched / self (bypasses mute)",
              onClick: () => {
                previewCosmeticEmote(row.id);
              },
            },
            "Preview",
          ),
          visSeg(
            `emote-fx-${row.id}-seg`,
            `${row.label} visibility`,
            mode,
            (next) => {
              setEmoteVisMode(row.id, next);
              opts.bump();
            },
          ),
        ),
      ),
    );
  }

  return kids;
}

/** For tests — pure decision mirror of the section gates. */
export function emoteFxSectionWouldRender(
  prefs: EmoteFxPrefs,
  query: string,
): boolean {
  void prefs;
  return countEmoteFxSettingsMatches(query) > 0;
}
