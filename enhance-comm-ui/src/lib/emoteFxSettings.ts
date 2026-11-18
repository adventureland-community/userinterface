/**
 * CommUiSettings accessors for cosmetic emote visibility prefs.
 */

import { getG } from "../host/al";
import {
  DEFAULT_EMOTE_FX_PREFS,
  listEmoteFxCatalog,
  mergeEmoteFxById,
  normalizeEmoteFxPrefs,
  type EmoteFxCatalogEntry,
  type EmoteFxPrefs,
  type EmoteVisMode,
} from "./emoteFxPrefs";
import { getSettings, patchSettings } from "./settings";

export function getEmoteFxPrefs(): EmoteFxPrefs {
  return normalizeEmoteFxPrefs(getSettings().emoteFx);
}

export function patchEmoteFxPrefs(
  partial: Partial<EmoteFxPrefs>,
): EmoteFxPrefs {
  const current = getEmoteFxPrefs();
  const byId =
    partial.byId != null
      ? mergeEmoteFxById(current.byId, partial.byId)
      : current.byId;
  const next = normalizeEmoteFxPrefs({
    ...current,
    ...partial,
    byId,
  });
  patchSettings({ emoteFx: next });
  return next;
}

export function resetEmoteFxPrefs(): EmoteFxPrefs {
  const next = normalizeEmoteFxPrefs(DEFAULT_EMOTE_FX_PREFS);
  patchSettings({ emoteFx: next });
  return next;
}

export function setEmoteVisMode(emoteId: string, mode: EmoteVisMode): EmoteFxPrefs {
  return patchEmoteFxPrefs({ byId: { [emoteId]: mode } });
}

export function setGlobalEmoteVisMode(mode: EmoteVisMode): EmoteFxPrefs {
  return patchEmoteFxPrefs({ mode });
}

export function listLiveEmoteFxCatalog(): EmoteFxCatalogEntry[] {
  return listEmoteFxCatalog(getG() || null);
}
