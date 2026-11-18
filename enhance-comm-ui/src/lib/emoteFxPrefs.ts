/**
 * Viewer-side cosmetic emote visibility prefs (stock play_cosmetic_emote).
 * Persisted on CommUiSettings.emoteFx.
 *
 * Keep this module free of `./settings` imports so settings can normalize
 * defaults at load without a circular TDZ.
 */

export type EmoteVisMode = "off" | "own" | "on";

export type EmoteFxPrefs = {
  /** Default visibility for every emote. */
  mode: EmoteVisMode;
  /**
   * Per skill-id override. Missing = inherit {@link mode}.
   */
  byId: Record<string, EmoteVisMode>;
};

export type EmoteFxCatalogEntry = {
  id: string;
  label: string;
  /** G.skills[id].skin when known — for GameIcon. */
  skin?: string;
};

/** Fallback labels when G.skills is not loaded yet. */
export const EMOTE_FX_CATALOG: readonly EmoteFxCatalogEntry[] = [
  { id: "drop_egg", label: "Drop Egg", skin: "whiteegg" },
  { id: "hearts_single", label: "Rising Hearts", skin: "emptyheart" },
  { id: "fart", label: "Fart", skin: "emote_fart" },
  { id: "wiggle", label: "Wiggle", skin: "emote_wiggle" },
  { id: "headwiggle", label: "Head Wiggle", skin: "emote_headwiggle" },
  { id: "joy", label: "Joy", skin: "emote_joy" },
  { id: "jump", label: "Jump", skin: "emote_jump" },
  { id: "superjump", label: "Super Jump", skin: "emote_superjump" },
  { id: "highfive", label: "High Five", skin: "emote_highfive" },
  { id: "boop", label: "Boop", skin: "emote_boop" },
  { id: "spotlight", label: "Spotlight", skin: "emote_spotlight" },
  { id: "pocketstorm", label: "Pocket Storm", skin: "emote_pocketstorm" },
  { id: "mirrordance", label: "Mirror Disco", skin: "emote_mirrordance" },
];

export const EMOTE_VIS_MODES: readonly EmoteVisMode[] = ["off", "own", "on"];

export const DEFAULT_EMOTE_FX_PREFS: EmoteFxPrefs = {
  mode: "on",
  byId: {},
};

export function emoteVisModeLabel(mode: EmoteVisMode): string {
  if (mode === "off") return "Off";
  if (mode === "own") return "Own";
  return "On";
}

export function normalizeEmoteVisMode(raw: unknown): EmoteVisMode | null {
  if (raw === "off" || raw === "own" || raw === "on") return raw;
  return null;
}

function normalizeById(raw: unknown): Record<string, EmoteVisMode> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, EmoteVisMode> = {};
  const keys = Object.keys(raw as Record<string, unknown>);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    if (!id) continue;
    const mode = normalizeEmoteVisMode((raw as Record<string, unknown>)[id]);
    if (mode) out[id] = mode;
  }
  return out;
}

/**
 * Migrate 0.19.5 checkbox prefs → Off/Own/On.
 * Legacy: enabled + showOwn + showOthers + muted[id].
 */
function migrateLegacyEmoteFx(raw: Record<string, unknown>): EmoteFxPrefs | null {
  if (normalizeEmoteVisMode(raw.mode)) return null;
  const hasLegacyFlags =
    typeof raw.enabled === "boolean" ||
    typeof raw.showOwn === "boolean" ||
    typeof raw.showOthers === "boolean" ||
    (raw.muted != null && typeof raw.muted === "object");
  if (!hasLegacyFlags) return null;

  let mode: EmoteVisMode = "on";
  if (raw.enabled === false) mode = "off";
  else if (raw.showOthers === false && raw.showOwn !== false) mode = "own";
  else if (raw.showOwn === false && raw.showOthers === false) mode = "off";

  const byId: Record<string, EmoteVisMode> = {};
  const muted = raw.muted;
  if (muted && typeof muted === "object") {
    const keys = Object.keys(muted as Record<string, unknown>);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      if ((muted as Record<string, unknown>)[id] === true) byId[id] = "off";
    }
  }
  return { mode, byId };
}

export function normalizeEmoteFxPrefs(raw: unknown): EmoteFxPrefs {
  if (!raw || typeof raw !== "object") {
    return { mode: "on", byId: {} };
  }
  const row = raw as Record<string, unknown>;
  const migrated = migrateLegacyEmoteFx(row);
  if (migrated) {
    return {
      mode: migrated.mode,
      byId: {
        ...migrated.byId,
        ...normalizeById(row.byId),
      },
    };
  }
  return {
    mode: normalizeEmoteVisMode(row.mode) || "on",
    byId: normalizeById(row.byId),
  };
}

/** Merge a byId patch; only keep valid modes. */
export function mergeEmoteFxById(
  current: Record<string, EmoteVisMode>,
  patch: Record<string, EmoteVisMode | null | undefined>,
): Record<string, EmoteVisMode> {
  const out: Record<string, EmoteVisMode> = { ...current };
  const keys = Object.keys(patch);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    const next = patch[id];
    if (next == null) {
      delete out[id];
      continue;
    }
    const mode = normalizeEmoteVisMode(next);
    if (mode) out[id] = mode;
  }
  return out;
}

/** Effective visibility for one skill (override or global). */
export function resolveEmoteVisMode(
  prefs: EmoteFxPrefs,
  emoteId: string,
): EmoteVisMode {
  if (emoteId && prefs.byId[emoteId]) return prefs.byId[emoteId];
  return prefs.mode;
}

/**
 * Whether stock play_cosmetic_emote should run for this cast.
 * Viewer-only — does not block casting or the server packet.
 */
export function shouldPlayCosmeticEmote(
  prefs: EmoteFxPrefs,
  opts: { emoteId: string; isOwn: boolean },
): boolean {
  const mode = resolveEmoteVisMode(prefs, opts.emoteId);
  if (mode === "off") return false;
  if (mode === "own") return opts.isOwn;
  return true;
}

/** Pure id/name match for “own” vs other players. */
export function emotePlayerMatchesSelf(
  player: { id?: unknown; name?: unknown } | null | undefined,
  self: { id?: unknown; name?: unknown } | null | undefined,
): boolean {
  if (!player || !self) return false;
  if (
    player.id != null &&
    self.id != null &&
    String(player.id) === String(self.id)
  ) {
    return true;
  }
  if (
    player.name != null &&
    self.name != null &&
    String(player.name) === String(self.name)
  ) {
    return true;
  }
  return false;
}

function catalogLabel(id: string): string | null {
  for (let i = 0; i < EMOTE_FX_CATALOG.length; i++) {
    if (EMOTE_FX_CATALOG[i].id === id) return EMOTE_FX_CATALOG[i].label;
  }
  return null;
}

function catalogSkin(id: string): string | undefined {
  for (let i = 0; i < EMOTE_FX_CATALOG.length; i++) {
    if (EMOTE_FX_CATALOG[i].id === id) return EMOTE_FX_CATALOG[i].skin;
  }
  return undefined;
}

function skillEmoteMeta(
  id: string,
  skills: Record<string, { name?: unknown; emote?: unknown; skin?: unknown }> | null,
): { label: string; skin?: string } {
  const skill = skills && skills[id];
  const label =
    catalogLabel(id) ||
    (skill && typeof skill.name === "string" && skill.name
      ? skill.name
      : id);
  const skin =
    (skill && typeof skill.skin === "string" && skill.skin
      ? skill.skin
      : undefined) || catalogSkin(id);
  return { label, skin };
}

/**
 * Emote skill ids for Settings — catalog first, then any extra G.skills with emote.
 */
export function listEmoteFxCatalog(
  G: {
    skills?: Record<string, { name?: unknown; emote?: unknown; skin?: unknown }>;
  } | null = null,
): EmoteFxCatalogEntry[] {
  const skills = G && G.skills ? G.skills : null;
  const seen = new Set<string>();
  const out: EmoteFxCatalogEntry[] = [];
  for (let i = 0; i < EMOTE_FX_CATALOG.length; i++) {
    const row = EMOTE_FX_CATALOG[i];
    seen.add(row.id);
    const meta = skillEmoteMeta(row.id, skills);
    out.push({ id: row.id, label: meta.label, skin: meta.skin });
  }
  if (skills) {
    const ids = Object.keys(skills);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (seen.has(id)) continue;
      const skill = skills[id];
      if (!skill || !skill.emote) continue;
      seen.add(id);
      const meta = skillEmoteMeta(id, skills);
      out.push({ id, label: meta.label, skin: meta.skin });
    }
  }
  return out;
}

export function emoteFxSettingsMatchesQuery(query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 2 + EMOTE_FX_CATALOG.length;
  let hits = 0;
  if (
    "emote emotes animation animations cosmetic mute disable off own on visibility".includes(
      q,
    ) ||
    "emote animations".includes(q)
  ) {
    hits += 1;
  }
  for (let i = 0; i < EMOTE_FX_CATALOG.length; i++) {
    const row = EMOTE_FX_CATALOG[i];
    if (row.id.includes(q) || row.label.toLowerCase().includes(q)) hits += 1;
  }
  return hits;
}
