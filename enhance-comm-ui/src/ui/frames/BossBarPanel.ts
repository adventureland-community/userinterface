import { e } from "../../host/react";
import { setXTarget } from "../../host/icons";
import { formatTime, getPercent } from "../../lib/format";
import { estimateTtk, getIncomingDps } from "../../meters/combatMeter";
import { activeBosses, findEntity } from "../../queries/entities";
import { ObservedUnit } from "../chrome/ObservedUnit";
import { FrameDummy } from "../chrome/FrameDummy";
import type { EntityLike } from "../../host/globals";
import { getSettings } from "../../lib/settings";
import { activeTheme } from "../../themes";
import { buildHpThresholdMarks } from "../../instance/monsterSpawns";

/** Rolling TTK from damage landed on this boss (10s window), or null. */
function bossTtkLabel(boss: EntityLike): string | null {
  const ttk = estimateTtk(boss.hp, getIncomingDps(boss.id));
  if (ttk == null) return null;
  return `TTK ${formatTime(ttk)}`;
}

export type BossBarPanelProps = {
  entities: EntityLike[];
  observing?: EntityLike | null;
  setSelectedEntity: (id: string) => void;
  /** When true and no bosses are active, render sample rows for layout edit. */
  layoutEdit?: boolean;
};

function bossThreat(entity: EntityLike, observingId?: string): number {
  if (!observingId || entity.type !== "monster") return 0;
  if (entity.target != null && String(entity.target) === observingId) return 1;
  return 0;
}

function hpRatio(entity: EntityLike): number {
  const max = entity.max_hp || 1;
  return (entity.hp || 0) / max;
}

/** Prefer bosses on the observer, then lowest HP%. */
function sortBosses(bosses: EntityLike[], observingId?: string): EntityLike[] {
  const copy = bosses.slice();
  copy.sort((a, b) => {
    const aOnMe = bossThreat(a, observingId);
    const bOnMe = bossThreat(b, observingId);
    if (aOnMe !== bOnMe) return bOnMe - aOnMe;
    const hpCmp = hpRatio(a) - hpRatio(b);
    if (Math.abs(hpCmp) > 0.0001) return hpCmp;
    return String(a.id).localeCompare(String(b.id));
  });
  return copy;
}

function aggroName(boss: EntityLike, entities: EntityLike[]): string | null {
  if (boss.target == null || boss.target === "") return null;
  const target = findEntity(entities, boss.target);
  if (target) return target.name || String(target.id);
  return String(boss.target);
}

const STACK_STYLE: Record<string, any> = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  width: "100%",
  pointerEvents: "none",
};

/**
 * Multi-boss HP stack: name, aggro, HP%, TTK, live effects, HP-threshold marks.
 * Mechanic chips live on instance cards; ability CDs on the timeline.
 */
export function BossBarPanel(props: BossBarPanelProps): any {
  const layout = activeTheme().layout ?? {};
  // ECU's thin boss bar has no room for MP unless the theme asks for it.
  const showMp = !!layout.bossShowMp;
  const showPortrait = getSettings().unitFramePortraits.bosses;
  // The panel scrolls, so themes with thick outlines can request extra padding.
  const stackStyle = layout.bossStackPadding
    ? { ...STACK_STYLE, boxSizing: "border-box", padding: layout.bossStackPadding }
    : STACK_STYLE;
  const bosses = sortBosses(
    activeBosses(props.entities),
    props.observing && props.observing.id != null
      ? String(props.observing.id)
      : undefined,
  );
  const obsId =
    props.observing && props.observing.id != null
      ? String(props.observing.id)
      : undefined;

  if (!bosses.length) {
    if (!props.layoutEdit) return null;
    return e(
      "div",
      { style: stackStyle },
      e(FrameDummy, {
        label: "Boss",
        sampleName: "Cooperative Boss",
        hpColor: "#8a2a2a",
        showMp,
        showEffectsPlaceholder: true,
        showAggroInBar: true,
      }),
    );
  }

  const rows: any[] = [];
  for (let i = 0; i < bosses.length; i++) {
    const boss = bosses[i];
    const onMe = bossThreat(boss, obsId) > 0;
    const aggro = aggroName(boss, props.entities);
    const ratio = hpRatio(boss);
    // Skip empty aggro — identical "—" chips look noisier than silence.
    const aggroLabel = onMe ? "you" : aggro || undefined;
    const mtype = typeof boss.mtype === "string" ? boss.mtype : "";
    const marks = mtype ? buildHpThresholdMarks(mtype, ratio) : [];
    rows.push(
      e(
        "div",
        {
          key: `boss-${String(boss.id)}`,
          style: {
            display: "flex",
            flexDirection: "column",
            cursor: "pointer",
            pointerEvents: "auto",
            outline: onMe ? "1px solid rgba(224,85,85,0.55)" : undefined,
            outlineOffset: "1px",
          },
          // No native title= — steals hover from in-bar buff cooltips.
          onClick: () => {
            setXTarget(boss);
            props.setSelectedEntity(String(boss.id));
          },
        },
        e(ObservedUnit, {
          entity: boss,
          hpColor: onMe ? "#d43838" : "#c42a2a",
          fontSize: "22px",
          showMp,
          showPortrait,
          showEffects: true,
          // Name · TTK · … · buffs · aggro · HP% (bare icons, no under-timers).
          effectsBeside: true,
          effectsCompact: true,
          effectsIconSize: 26,
          effectsMaxVisible: 3,
          midLabel: bossTtkLabel(boss),
          trailing: getPercent(ratio, 1),
          aggroLabel,
          aggroCtype: findEntity(props.entities, boss.target)?.ctype,
          aggroHot: onMe,
          hpThresholdMarks: marks.length ? marks : undefined,
          onSelect: (id: string) => {
            setXTarget(boss);
            props.setSelectedEntity(id);
          },
        }),
      ),
    );
  }

  return e("div", { style: stackStyle }, ...rows);
}
