/**
 * Settings → Drawings — map rings, entity lines, labels, and per-ability appearance.
 * Persistence is vizSettings; this pane is checkboxes + tags only.
 */

import { getG } from "../../../host/al";
import { e, getReact } from "../../../host/react";
import {
  conditionDisplayName,
  isConditionDebuff,
  isConditionShownByClient,
} from "../../../lib/gameIcon";
import { getSettings, patchSettings } from "../../../lib/settings";
import { activeTheme } from "../../../themes";
import {
  COMBAT_TEXT_PREFS_CURRENT,
  COMBAT_TEXT_PREFS_QUIET_FARM,
  type CombatTextCrowdMode,
  type CombatTextMotion,
  type CombatTextPrefs,
} from "../../../lib/combatTextSettings";
import {
  overlayToggleSectionsForPane,
  type OverlayToggleDef,
  type OverlayToggleSection,
} from "../../../viz/overlayToggleCatalog";
import {
  startWorldOverlay,
  stopWorldOverlay,
} from "../../../viz/startWorldOverlay";
import {
  getVizSettings,
  patchVizSettings,
  resetVizSettings,
  subscribeVizSettings,
  type VizSettingKey,
} from "../../../viz/vizSettings";
import {
  settingsCheckboxRow,
  settingsSection,
  settingsSectionId,
  type SettingsSubsection,
} from "./settingsPaneChrome";
import {
  InGameAbilityRulesSectionMemo,
  countInGameAbilityRuleMatches,
} from "./inGameAbilityRulesSection";
import { resetVizAbilityRules } from "../../../viz/vizAbilityRules";
import { resetEmoteFxPrefs } from "../../../lib/emoteFxSettings";
import {
  countEmoteFxSettingsMatches,
  emoteFxSubsection,
  renderEmoteFxSettingsSection,
} from "./emoteFxSettingsSection";

function buildDrawingsSubsections(): readonly SettingsSubsection[] {
  const out: SettingsSubsection[] = [
    { id: settingsSectionId("Master"), label: "Master" },
    { id: settingsSectionId("Combat text"), label: "Combat text" },
  ];
  const drawing = overlayToggleSectionsForPane("drawings");
  for (let i = 0; i < drawing.length; i++) {
    const section = drawing[i];
    out.push({ id: settingsSectionId(section.title), label: section.title });
    if (section.id === "labels") {
      out.push({
        id: settingsSectionId("Ability appearance"),
        label: "Ability appearance",
      });
    }
  }
  out.push(emoteFxSubsection());
  return out;
}

export const DRAWINGS_SUBSECTIONS: readonly SettingsSubsection[] =
  buildDrawingsSubsections();

function worldOverlayMatches(query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return "world overlay drawings vision fog map rings performance battery gpu".includes(
    q,
  );
}

function combatTextMatches(query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    "combat text damage floater floating sct hit numbers " +
    "base size alpha opacity fade transparent off-target crits small hits merge heal mp nameplatesct " +
    "aoe farm crowd clump mtype radius combine cleave splash explosion volley 5shot skill names blast motion animation fountain spot diagonal pinned burn sparkles effect debuff stun poison freeze penalty cooldown hide callouts class color backdrop"
  ).includes(q);
}

function combatTextPrefs(): CombatTextPrefs {
  return getSettings().combatText || COMBAT_TEXT_PREFS_CURRENT;
}

function patchCombatText(
  partial: Partial<CombatTextPrefs>,
  bump: () => void,
): void {
  const prefs = combatTextPrefs();
  patchSettings({
    combatText: {
      ...prefs,
      ...partial,
      edited: [...new Set([...prefs.edited, ...Object.keys(partial)])],
    },
  });
  bump();
}

function combatTextNumberRow(
  key: string,
  label: string,
  value: number,
  opts: {
    min: number;
    max: number;
    step: number;
    help?: string;
    format?: (n: number) => string;
    onChange: (n: number) => void;
  },
): any {
  return e(
    "div",
    { key, className: "ecu-settings-row" },
    e(
      "div",
      { className: "ecu-settings-row-copy" },
      e("span", { className: "ecu-settings-row-label" }, label),
      opts.help
        ? e("span", { className: "ecu-settings-help" }, opts.help)
        : null,
    ),
    e("input", {
      type: "number",
      min: opts.min,
      max: opts.max,
      step: opts.step,
      value: opts.format ? opts.format(value) : String(value),
      onChange: (ev: { target: { value: string } }) => {
        const n = Number(ev.target.value);
        if (!Number.isFinite(n)) return;
        opts.onChange(n);
      },
    }),
  );
}

const MOTION_LABELS: Record<CombatTextMotion, string> = {
  fountain: "Fountain",
  seated: "Own spot",
};

const CROWD_MODE_LABELS: Record<CombatTextCrowdMode, string> = {
  off: "Off",
  clump: "Clump",
  mtype: "By mob type",
};

/** A button per debuff of the game, on while combat text shows it. */
function debuffsRow(ct: CombatTextPrefs, bump: () => void): any {
  const debuffs = Object.keys(getG()?.conditions ?? {})
    // Burn has a setting of its own.
    .filter((id) => id !== "burned" && isConditionDebuff(id))
    .map((id) => ({
      id,
      name: conditionDisplayName(id),
      isShown: ct.debuffs[id] ?? isConditionShownByClient(id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return e(
    "div",
    { key: "ct-debuffs", className: "ecu-settings-row", style: { display: "block" } },
    e(
      "div",
      { className: "ecu-settings-row-copy" },
      e("span", { className: "ecu-settings-row-label" }, "Debuffs to show"),
      e(
        "span",
        { className: "ecu-settings-help" },
        "Click to show or hide one in combat text. Until you do, those the game itself hides are off, like Penalty Cooldown.",
      ),
    ),
    e(
      "div",
      {
        className: "ecu-settings-seg",
        role: "group",
        "aria-label": "Debuffs to show",
        style: { flexWrap: "wrap", gap: "4px", marginTop: "6px", padding: "4px" },
      },
      ...debuffs.map(({ id, name, isShown }) =>
        e(
          "button",
          {
            key: id,
            type: "button",
            className: isShown ? "is-on" : "",
            "aria-pressed": isShown ? "true" : "false",
            onClick: () => patchCombatText({ debuffs: { ...ct.debuffs, [id]: !isShown } }, bump),
          },
          name,
        ),
      ),
    ),
  );
}

function renderCombatTextKnobRows(bump: () => void): any[] {
  const ct =
    activeTheme().combatText?.themePrefs(combatTextPrefs()) ?? combatTextPrefs();
  const rows: any[] = [
    settingsSection("Combat text"),
    activeTheme().combatText
      ? e(
          "p",
          { key: "ct-theme", className: "ecu-settings-help" },
          `Number motion, opacity, merge window, and the 2X backdrop follow ${activeTheme().label} until you change them.`,
        )
      : null,
    e(
      "div",
      { key: "ct-motion", className: "ecu-settings-row" },
      e(
        "div",
        { className: "ecu-settings-row-copy" },
        e("span", { className: "ecu-settings-row-label" }, "Number motion"),
        e(
          "span",
          { className: "ecu-settings-help" },
          "Fountain = numbers pop up, arc aside, and fall. Own spot = each takes a free spot near its target and rises slowly, so none overlap.",
        ),
      ),
      e(
        "div",
        { className: "ecu-settings-seg", role: "group", "aria-label": "Number motion" },
        ...Object.entries(MOTION_LABELS).map(([motion, label]) =>
          e(
            "button",
            {
              key: motion,
              type: "button",
              className: ct.motion === motion ? "is-on" : "",
              "aria-pressed": ct.motion === motion ? "true" : "false",
              onClick: () => patchCombatText({ motion: motion as CombatTextMotion }, bump),
            },
            label,
          ),
        ),
      ),
    ),
    combatTextNumberRow("ct-base-size", "Base size", ct.baseSize, {
      min: 8,
      max: 28,
      step: 1,
      help: "NameplateSCT formatting.size — PIXI font size before quality.",
      onChange: (n) => patchCombatText({ baseSize: n }, bump),
    }),
    combatTextNumberRow("ct-alpha", "Opacity", ct.alpha, {
      min: 0.2,
      max: 1,
      step: 0.05,
      help: "How solid the text is. 1 = fully solid.",
      onChange: (n) => patchCombatText({ alpha: n }, bump),
    }),
    combatTextNumberRow("ct-fade", "Fade-out", ct.fadeShare, {
      min: 0,
      max: 0.9,
      step: 0.04,
      help: "Share of its time on screen a text spends fading away. 0 = solid until it is gone.",
      onChange: (n) => patchCombatText({ fadeShare: n }, bump),
    }),
    settingsCheckboxRow(
      "ct-off-target",
      "Off-target look",
      !!ct.offTargetEnabled,
      (next) => patchCombatText({ offTargetEnabled: next }, bump),
      {
        help: "Dim floaters on entities that are not your current target.",
      },
    ),
  ];
  if (ct.offTargetEnabled) {
    rows.push(
      combatTextNumberRow("ct-off-size", "Off-target size ×", ct.offTargetSize, {
        min: 0.3,
        max: 1,
        step: 0.05,
        onChange: (n) => patchCombatText({ offTargetSize: n }, bump),
      }),
      combatTextNumberRow(
        "ct-off-alpha",
        "Off-target alpha ×",
        ct.offTargetAlpha,
        {
          min: 0.2,
          max: 1,
          step: 0.05,
          onChange: (n) => patchCombatText({ offTargetAlpha: n }, bump),
        },
      ),
    );
  }
  rows.push(
    settingsCheckboxRow(
      "ct-embiggen",
      "Embiggen crits",
      ct.embiggenCrits !== false,
      (next) => patchCombatText({ embiggenCrits: next }, bump),
    ),
  );
  if (ct.embiggenCrits !== false) {
    rows.push(
      combatTextNumberRow("ct-crits-scale", "Crits scale", ct.critsScale, {
        min: 1,
        max: 2.5,
        step: 0.05,
        onChange: (n) => patchCombatText({ critsScale: n }, bump),
      }),
    );
  }
  rows.push(
    combatTextNumberRow(
      "ct-small-scale",
      "Small hits scale",
      ct.smallHitsScale,
      {
        min: 0.33,
        max: 1,
        step: 0.01,
        help: "Shrink hits below half your recent average. Merge already folds same-target spam.",
        onChange: (n) => patchCombatText({ smallHitsScale: n }, bump),
      },
    ),
    combatTextNumberRow(
      "ct-hide-thresh",
      "Hide below",
      ct.hideHitsThreshold,
      {
        min: 0,
        max: 100000,
        step: 10,
        help: "Hard drop damage under this amount (0 = never).",
        onChange: (n) => patchCombatText({ hideHitsThreshold: n }, bump),
      },
    ),
    combatTextNumberRow("ct-merge", "Merge window (ms)", ct.mergeWindowMs, {
      min: 80,
      max: 500,
      step: 10,
      help: "Rapid same-target hits collapse into one floater.",
      onChange: (n) => patchCombatText({ mergeWindowMs: n }, bump),
    }),
    settingsSection("AoE skills"),
    settingsCheckboxRow(
      "ct-skill-names",
      "Skill names",
      ct.skillNames,
      (next) => patchCombatText({ skillNames: next }, bump),
      { help: "CLEAVE!, STAB!, and others over their numbers. Off = just the icon." },
    ),
    e(
      "div",
      { key: "ct-blast-mode", className: "ecu-settings-row" },
      e(
        "div",
        { className: "ecu-settings-row-copy" },
        e("span", { className: "ecu-settings-row-label" }, "AoE skill packing"),
        e(
          "span",
          { className: "ecu-settings-help" },
          "Compact = one total per cast, with the number of mobs hit (2X behind it on crit). Explicit = every mob's number, no total.",
        ),
      ),
      e(
        "div",
        { className: "ecu-settings-seg", role: "group", "aria-label": "AoE skill packing" },
        ...(["compact", "explicit"] as const).map((mode) => {
          const on = (ct.blastMode ?? "compact") === mode;
          return e(
            "button",
            {
              key: "blast-" + mode,
              type: "button",
              className: on ? "is-on" : "",
              "aria-pressed": on ? "true" : "false",
              onClick: () => patchCombatText({ blastMode: mode }, bump),
            },
            mode === "compact" ? "Compact" : "Explicit",
          );
        }),
      ),
    ),
    ...((ct.blastMode ?? "compact") === "compact"
      ? [
          settingsCheckboxRow(
            "ct-pack-cleave",
            "Combine cleave / shadowstrike",
            ct.packCleave !== false,
            (next) => patchCombatText({ packCleave: next }, bump),
          ),
          settingsCheckboxRow(
            "ct-pack-splash",
            "Combine explosion / blast splash",
            ct.packSplash !== false,
            (next) => patchCombatText({ packSplash: next }, bump),
            { help: "One total per attack." },
          ),
          settingsCheckboxRow(
            "ct-pack-volley",
            "Combine 3-Shot / 5-Shot / Fan of Knives",
            ct.packVolley !== false,
            (next) => patchCombatText({ packVolley: next }, bump),
            { help: "One total per cast, counted up as it lands. Off = every arrow's own number." },
          ),
          settingsCheckboxRow(
            "ct-split-crit-packs",
            "Split crit totals in cleave / volley",
            ct.splitCritPacks === true,
            (next) => patchCombatText({ splitCritPacks: next }, bump),
            { help: "Keep crit hits in their own pack total apart from non-crit hits." },
          ),
          ct.motion === "fountain" && e(
            "div",
            { key: "ct-blast-motion", className: "ecu-settings-row" },
            e(
              "div",
              { className: "ecu-settings-row-copy" },
              e("span", { className: "ecu-settings-row-label" }, "AoE total motion"),
              e(
                "span",
                { className: "ecu-settings-help" },
                "Away = diagonal, away from the attacker. Alternate = diagonal, left/right in turn. Arc = up then falls. Pinned = stays over the pack.",
              ),
            ),
            e(
              "div",
              { className: "ecu-settings-seg", role: "group", "aria-label": "AoE total motion" },
              ...(["away", "alternate", "arc", "pinned"] as const).map((m) => {
                const on = (ct.blastMotion ?? "away") === m;
                return e(
                  "button",
                  {
                    key: "blast-motion-" + m,
                    type: "button",
                    className: on ? "is-on" : "",
                    "aria-pressed": on ? "true" : "false",
                    onClick: () => patchCombatText({ blastMotion: m }, bump),
                  },
                  m === "away"
                    ? "Away"
                    : m === "alternate"
                      ? "Alternate"
                      : m === "arc"
                        ? "Arc"
                        : "Pinned",
                );
              }),
            ),
          ),
          combatTextNumberRow("ct-pack-min", "Combine from", ct.packMinTargets ?? 2, {
            min: 2,
            max: 5,
            step: 1,
            help: "Mobs one AoE skill cast must hit before it becomes a total.",
            onChange: (n) => patchCombatText({ packMinTargets: n }, bump),
          }),
        ]
      : []),
    settingsSection("AoE farm / crowd clutter"),
    e(
      "div",
      { key: "ct-crowd-mode", className: "ecu-settings-row" },
      e(
        "div",
        { className: "ecu-settings-row-copy" },
        e("span", { className: "ecu-settings-row-label" }, "Crowd grouping"),
        e(
          "span",
          { className: "ecu-settings-help" },
          "Reduce clutter in big farms by folding plain monster hits together (skills keep their own numbers). Clump = nearby mobs within radius. By mob type = same monster type.",
        ),
      ),
      e(
        "div",
        { className: "ecu-settings-seg", role: "group", "aria-label": "Crowd grouping" },
        ...(["off", "clump", "mtype"] as const).map((mode) => {
          const on = (ct.crowdMode ?? "off") === mode;
          return e(
            "button",
            {
              key: "crowd-" + mode,
              type: "button",
              className: on ? "is-on" : "",
              "aria-pressed": on ? "true" : "false",
              onClick: () =>
                patchCombatText(
                  { crowdMode: mode, clumpMerge: mode === "clump" },
                  bump,
                ),
            },
            CROWD_MODE_LABELS[mode],
          );
        }),
      ),
    ),
    ...((ct.crowdMode ?? "off") !== "off"
      ? [
          combatTextNumberRow(
            "ct-crowd-radius",
            ct.crowdMode === "mtype" ? "Crowd radius (px, 0 = all)" : "Crowd radius (px)",
            ct.crowdRadius ?? 48,
            {
              min: ct.crowdMode === "mtype" ? 0 : 16,
              max: 320,
              step: 8,
              help:
                ct.crowdMode === "mtype"
                  ? "World distance to group same-type mobs. 0 groups all mobs of that type on screen."
                  : "World distance for folding stacked/nearby monster hits together.",
              onChange: (n) => patchCombatText({ crowdRadius: n }, bump),
            },
          ),
          combatTextNumberRow(
            "ct-crowd-min-mobs",
            "Activate from (mobs)",
            ct.crowdMinMobs ?? 4,
            {
              min: 2,
              max: 20,
              step: 1,
              help: "Minimum matching monsters in range before crowd grouping kicks in.",
              onChange: (n) => patchCombatText({ crowdMinMobs: n }, bump),
            },
          ),
        ]
      : []),
    settingsCheckboxRow(
      "ct-merge-callouts",
      "Merge callouts",
      ct.mergeCallouts,
      (next) => patchCombatText({ mergeCallouts: next }, bump),
      {
        help: "The same word on targets close together becomes one, as in FREEZE! ×7. The watched character keeps its own.",
      },
    ),
    settingsCheckboxRow(
      "ct-class-colors",
      "Class-colored damage",
      ct.classColors !== false,
      (next) => patchCombatText({ classColors: next }, bump),
      { help: "Party hits use the attacker's class color. Off = stock white." },
    ),
    combatTextNumberRow("ct-crit-backdrop", "Crit 2X backdrop opacity", ct.critBackdropAlpha ?? 0.36, {
      min: 0,
      max: 0.8,
      step: 0.02,
      help: "Faint 2X behind crit numbers. 0 = off.",
      onChange: (n) => patchCombatText({ critBackdropAlpha: n }, bump),
    }),
    settingsCheckboxRow(
      "ct-burn-foot",
      "Burn total under feet",
      ct.burnFootLabel !== false,
      (next) => patchCombatText({ burnFootLabel: next }, bump),
      { help: "Running total while burning, popped once at the end. Off = every tick floats." },
    ),
    settingsCheckboxRow(
      "ct-effect-icons",
      "Effect icons under feet",
      ct.effectIcons !== false,
      (next) => patchCombatText({ effectIcons: next }, bump),
      { help: "Debuffs (stun, poison, …) pop their name once, then sit as an icon under the feet until they wear off." },
    ),
    ct.effectIcons !== false && debuffsRow(ct, bump),
    settingsCheckboxRow(
      "ct-heal-icons",
      "Icons + heal sparkles",
      ct.healIcons !== false,
      (next) => patchCombatText({ healIcons: next }, bump),
      { help: "The game's icons of skills, heals, and potions before their numbers, and sparkles on heals." },
    ),
    settingsCheckboxRow(
      "ct-show-dmg",
      "Show damage",
      ct.showDamage !== false,
      (next) => patchCombatText({ showDamage: next }, bump),
    ),
    settingsCheckboxRow(
      "ct-show-heal",
      "Show heals",
      ct.showHeal !== false,
      (next) => patchCombatText({ showHeal: next }, bump),
    ),
    settingsCheckboxRow(
      "ct-show-mp",
      "Show MP",
      ct.showMp !== false,
      (next) => patchCombatText({ showMp: next }, bump),
    ),
    e(
      "div",
      { key: "ct-presets", className: "ecu-settings-row" },
      e(
        "div",
        { className: "ecu-settings-row-copy" },
        e("span", { className: "ecu-settings-row-label" }, "Presets"),
        e(
          "span",
          { className: "ecu-settings-help" },
          "Default = AoE-friendly. Dense = tighter for multi-bot packs.",
        ),
      ),
      e(
        "div",
        { className: "ecu-settings-seg", role: "group", "aria-label": "Presets" },
        e(
          "button",
          {
            type: "button",
            onClick: () => {
              patchSettings({ combatText: { ...COMBAT_TEXT_PREFS_CURRENT } });
              bump();
            },
          },
          "Default",
        ),
        e(
          "button",
          {
            type: "button",
            onClick: () => {
              patchSettings({
                combatText: { ...COMBAT_TEXT_PREFS_QUIET_FARM },
              });
              bump();
            },
          },
          "Dense",
        ),
      ),
    ),
  );
  return rows;
}

export type InGameSettingsPaneProps = {
  query?: string;
};

type InGameSectionDef = {
  title: string;
  matchesQuery: (query: string) => number;
  render: (args: {
    settings: ReturnType<typeof getVizSettings>;
    setKey: (key: VizSettingKey, next: boolean) => void;
    bump: () => void;
    query: string;
  }) => any[];
};

function tagLabel(tag: OverlayToggleDef["tag"]): string | null {
  if (!tag) return null;
  switch (tag) {
    case "static":
      return "static";
    case "debug":
      return "debug";
    default: {
      const _never: never = tag;
      void _never;
      return null;
    }
  }
}

function matchesOverlayToggle(
  def: OverlayToggleDef,
  title: string,
  query: string,
): boolean {
  if (!query) return true;
  const hay =
    `${title} ${def.label} ${def.key} ${def.help || ""} ${def.tag || ""}`.toLowerCase();
  return hay.indexOf(query) !== -1;
}

function countOverlayToggleMatches(
  title: string,
  defs: readonly OverlayToggleDef[],
  query: string,
): number {
  if (!query) return defs.length;
  let total = 0;
  for (let i = 0; i < defs.length; i++) {
    if (matchesOverlayToggle(defs[i], title, query)) total += 1;
  }
  return total;
}

function renderOverlaySection(
  title: string,
  defs: readonly OverlayToggleDef[],
  settings: ReturnType<typeof getVizSettings>,
  setKey: (key: VizSettingKey, next: boolean) => void,
  query: string,
): any[] {
  const rows: any[] = [];
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    if (!matchesOverlayToggle(def, title, query)) continue;
    rows.push(
      settingsCheckboxRow(
        def.key,
        def.label,
        settings[def.key],
        (next) => setKey(def.key, next),
        {
          help: def.help,
          tag: tagLabel(def.tag) || undefined,
        },
      ),
    );
  }
  if (!rows.length) return [];
  return [settingsSection(title), ...rows];
}

function catalogSectionToInGameSection(
  sec: OverlayToggleSection,
): InGameSectionDef {
  return {
    title: sec.title,
    matchesQuery: (query) =>
      countOverlayToggleMatches(sec.title, sec.defs, query),
    render: ({ settings, setKey, query }) =>
      renderOverlaySection(sec.title, sec.defs, settings, setKey, query),
  };
}

const ABILITY_APPEARANCE_SECTION: InGameSectionDef = {
  title: "Ability appearance",
  matchesQuery: countInGameAbilityRuleMatches,
  render: ({ bump, query }) => [
    e(InGameAbilityRulesSectionMemo, {
      key: "abil-rules",
      bump,
      query,
    }),
  ],
};

function buildInGameSections(): readonly InGameSectionDef[] {
  const drawing = overlayToggleSectionsForPane("drawings");
  const out: InGameSectionDef[] = [];
  for (let i = 0; i < drawing.length; i++) {
    const section = drawing[i];
    out.push(catalogSectionToInGameSection(section));
    if (section.id === "labels") out.push(ABILITY_APPEARANCE_SECTION);
  }
  return out;
}

const IN_GAME_SECTIONS = buildInGameSections();

function InGameSettingsPaneView(props: InGameSettingsPaneProps): any {
  const React = getReact();
  const [, bump] = React.useState(0);
  React.useEffect(
    () => subscribeVizSettings(() => bump((n: number) => n + 1)),
    [],
  );
  const settings = getVizSettings();
  const query = React.useMemo(
    () =>
      String(props.query || "")
        .trim()
        .toLowerCase(),
    [props.query],
  );
  const setKey = React.useCallback((key: VizSettingKey, next: boolean) => {
    patchVizSettings({ [key]: next });
  }, []);
  const forceBump = React.useCallback(() => bump((n: number) => n + 1), []);
  const kids = React.useMemo(() => {
    const ecuSettings = getSettings();
    const nextKids: any[] = [
      e(
        "p",
        { key: "lead", className: "ecu-settings-lead" },
        "Rings, labels, entity lines, combat text, cosmetic emotes, and debug overlays for the /comm world map.",
      ),
    ];
    if (worldOverlayMatches(query) || combatTextMatches(query)) {
      nextKids.push(settingsSection("Master"));
      if (worldOverlayMatches(query)) {
        nextKids.push(
          settingsCheckboxRow(
            "overlay",
            "World overlay loop",
            ecuSettings.worldOverlayEnabled !== false,
            (next) => {
              patchSettings({ worldOverlayEnabled: next });
              if (next) startWorldOverlay();
              else stopWorldOverlay();
              forceBump();
            },
            {
              help: "Master switch for rings, vision fog, and other PIXI drawings. Off saves GPU; socket combat tracking is unchanged.",
            },
          ),
        );
      }
      if (combatTextMatches(query)) {
        nextKids.push(
          settingsCheckboxRow(
            "combat-text",
            "Combat text",
            ecuSettings.combatTextEnabled !== false,
            (next) => {
              patchSettings({ combatTextEnabled: next });
              forceBump();
            },
            {
              help: "Modern damage numbers — rise, pop, and scale with hit size. Off restores Adventure Land's stock floaters.",
            },
          ),
        );
      }
    }
    if (ecuSettings.combatTextEnabled !== false && combatTextMatches(query)) {
      const knobRows = renderCombatTextKnobRows(forceBump);
      for (let i = 0; i < knobRows.length; i++) nextKids.push(knobRows[i]);
    }
    for (let i = 0; i < IN_GAME_SECTIONS.length; i++) {
      const section = IN_GAME_SECTIONS[i];
      if (query && section.matchesQuery(query) === 0) continue;
      const rows = section.render({
        settings,
        setKey,
        bump: forceBump,
        query,
      });
      for (let j = 0; j < rows.length; j++) nextKids.push(rows[j]);
    }
    {
      const emoteRows = renderEmoteFxSettingsSection({
        query,
        bump: forceBump,
      });
      for (let j = 0; j < emoteRows.length; j++) nextKids.push(emoteRows[j]);
    }
    nextKids.push(
      e(
        "div",
        { key: "reset", className: "ecu-settings-row" },
        e("span", null, "Reset drawing defaults"),
        e(
          "button",
          {
            type: "button",
            className: "ecu-settings-reset",
            onClick: () => {
              resetVizSettings();
              resetVizAbilityRules();
              resetEmoteFxPrefs();
              forceBump();
            },
          },
          "Reset",
        ),
      ),
    );
    if (nextKids.length === 2) {
      nextKids.splice(
        1,
        0,
        e(
          "p",
          { key: "empty", className: "ecu-settings-help" },
          "No drawing settings match this search.",
        ),
      );
    }
    return nextKids;
  }, [forceBump, query, setKey, settings]);
  return e("div", null, ...kids);
}

let paneMemo: ((props: InGameSettingsPaneProps) => any) | null = null;

export function countInGameSettingsMatches(query: string): number {
  const q = query.trim().toLowerCase();
  let total = 0;
  if (worldOverlayMatches(q)) total += 1;
  if (combatTextMatches(q)) total += 1;
  for (let i = 0; i < IN_GAME_SECTIONS.length; i++) {
    total += IN_GAME_SECTIONS[i].matchesQuery(q);
  }
  total += countEmoteFxSettingsMatches(q);
  return total;
}

export function InGameSettingsPane(props?: InGameSettingsPaneProps): any {
  const React = getReact();
  if (!paneMemo) paneMemo = React.memo(InGameSettingsPaneView);
  return e(paneMemo, props || {});
}
