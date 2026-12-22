import { e } from "../../host/react";
import { getPercent } from "../../lib/format";
import type { EntityLike } from "../../host/globals";
import type { HpThresholdMark } from "../../instance/monsterSpawns";
import { getHpBarGhosts } from "../../meters/pendingProjectiles";
import { activeTheme } from "../../themes";
import { HpThresholdMarkChip } from "./HpThresholdMarkChip";
import { UnitPortrait } from "./UnitPortrait";

export type VitalsColumnProps = {
  hp: number;
  maxHp: number;
  mp?: number;
  maxMp?: number;
  hpColor?: string;
  showMp?: boolean;
  children?: any;
  onClick?: () => void;
  nameStyle?: any;
  /** Entity id — enables in-flight damage/heal ghosts from projectiles. */
  entityId?: string | number | null;
  /** G.monsters hp-threshold spawn marks (boss bars). */
  hpThresholdMarks?: HpThresholdMark[];
  /** Below: only themes with their own `UnitVitals` draw these. */
  entity?: EntityLike;
  isCompact?: boolean;
  isBoss?: boolean;
  /** Whom a boss is after. */
  target?: { name: string; ctype?: string };
  /** A boss's row of effects, to share a line with its target. */
  effects?: any;
  /** The watched character. */
  isFocused?: boolean;
  /** Aggro / fear / selected tint. */
  frameColor?: string;
  /** Whether to show a portrait beside the bars (from base unitFramePortraits setting). */
  showPortrait?: boolean;
  portraitSize?: number;
};

/**
 * In-flight damage on remaining HP and heal into missing HP, as 0-1 spans of the bar.
 * No recent hits — landed ones already shortened the fill.
 */
export function hpGhostSpans(
  props: Pick<VitalsColumnProps, "hp" | "maxHp" | "entityId">,
) {
  const MIN_GHOST_PCT = 0.02;
  const max = props.maxHp > 0 ? props.maxHp : 1;
  const cur = Math.max(0, props.hp || 0);
  const hpPct = cur / max;
  const ghosts = getHpBarGhosts(props.entityId);
  const damage = Math.min(cur, Math.max(0, ghosts.pendingDamage));
  const damageWidth =
    damage > 0 ? Math.max(damage / max, Math.min(MIN_GHOST_PCT, hpPct)) : 0;
  const heal = Math.min(
    Math.max(0, max - cur),
    Math.max(0, ghosts.pendingHeal),
  );
  const healWidth =
    heal > 0 ? Math.max(heal / max, Math.min(MIN_GHOST_PCT, 1 - hpPct)) : 0;
  return {
    damageStart: hpPct - damageWidth,
    damageWidth,
    healStart: hpPct,
    healWidth,
  };
}

/** Stable HP track height from name font — fear/CC badges must not grow it. */
function hpBarHeightPx(nameStyle?: Record<string, any>): number {
  const fs = nameStyle && nameStyle.fontSize;
  let px = 21;
  if (typeof fs === "number" && Number.isFinite(fs) && fs > 0) {
    px = fs;
  } else if (typeof fs === "string") {
    const m = /^(\d+(?:\.\d+)?)px$/i.exec(fs.trim());
    if (m) px = parseFloat(m[1]);
  }
  // Matches prior padding+line box (~5+5 + 1.25×font) without room for a 26px fear icon.
  return Math.max(30, Math.round(px * 1.25 + 10));
}

export function VitalsColumn(props: VitalsColumnProps): any {
  const themed = activeTheme().UnitVitals;
  // Keyed, or another target's HP would slide in as damage.
  if (themed) return e(themed, { ...props, key: props.entityId });
  const {
    hp,
    maxHp,
    mp,
    maxMp,
    hpColor = "red",
    showMp = true,
    children,
    onClick,
    nameStyle,
    hpThresholdMarks,
  } = props;

  const max = maxHp > 0 ? maxHp : 1;
  const cur = Math.max(0, hp || 0);
  const hpPct = cur / max;
  const mpPct = maxMp && maxMp > 0 ? (mp || 0) / maxMp : 0;
  const barH = hpBarHeightPx(nameStyle);
  const marks = hpThresholdMarks || [];

  // Bar model: red = HP left, black = already lost.
  const {
    damageStart: pendingStartPct,
    damageWidth: pendingDmgW,
    healWidth: healGhostW,
  } = hpGhostSpans(props);

  const barsCol = e(
    "div",
    {
      style: {
        display: "flex",
        flex: "1 1 auto",
        width: "100%",
        flexDirection: "column",
        minWidth: 0,
        pointerEvents: "none",
      },
    },
    e(
      "div",
      {
        style: {
          background: "black",
          position: "relative",
          width: "100%",
          height: `${barH}px`,
          minHeight: `${barH}px`,
          maxHeight: `${barH}px`,
          boxSizing: "border-box",
          // Fear pill may paint slightly outside; do not clip to an L-shape.
          overflow: "visible",
        },
      },
      e("div", {
        style: {
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: getPercent(hpPct, 1),
          background: hpColor,
        },
      }),
      pendingDmgW > 0.0005
        ? e("div", {
            className: "comm-hp-ghost is-pending-damage",
            style: {
              position: "absolute",
              top: 0,
              bottom: 0,
              left: getPercent(pendingStartPct, 1),
              width: getPercent(pendingDmgW, 1),
              // Incoming — amber on the trailing edge of remaining HP.
              background: "rgba(255, 200, 50, 0.85)",
              boxShadow: "inset 1px 0 0 rgba(0,0,0,0.35)",
              pointerEvents: "none",
              zIndex: 0,
            },
          })
        : null,
      healGhostW > 0.0005
        ? e("div", {
            className: "comm-hp-ghost is-heal",
            style: {
              position: "absolute",
              top: 0,
              bottom: 0,
              left: getPercent(hpPct, 1),
              width: getPercent(healGhostW, 1),
              // Into missing HP (black track).
              background: "rgba(70, 220, 120, 0.75)",
              boxShadow: "inset 1px 0 0 rgba(0,0,0,0.25)",
              pointerEvents: "none",
              zIndex: 0,
            },
          })
        : null,
      e(
        "div",
        {
          style: Object.assign(
            {
              padding: "0 10px",
              whiteSpace: "nowrap",
              overflow: "visible",
              position: "relative",
              textShadow: "none",
              fontWeight: "normal",
              cursor: onClick ? "pointer" : undefined,
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              lineHeight: "1.25",
              zIndex: 1,
              pointerEvents: onClick ? "auto" : "none",
            },
            nameStyle || {},
          ),
          onClick,
        },
        children,
      ),
      // After the name row so phase cooltips sit above the click/label layer.
      ...marks.map((m) => e(HpThresholdMarkChip, { key: m.key, mark: m })),
    ),
    showMp
      ? e(
          "div",
          {
            style: {
              background: "black",
              width: "100%",
              height: "5px",
              boxSizing: "border-box",
            },
          },
          e("div", {
            style: {
              background: "#3a5fd4",
              height: "100%",
              width: getPercent(mpPct, 1),
            },
          }),
        )
      : null,
  );

  if (!props.showPortrait || !props.entity) return barsCol;

  const portraitPx = props.portraitSize ?? barH + (showMp ? 5 : 0);
  return e(
    "div",
    {
      className: "ecu-vitals-with-portrait",
      style: {
        display: "flex",
        alignItems: "stretch",
        gap: "4px",
        width: "100%",
        minWidth: 0,
        pointerEvents: "none",
      },
    },
    e(UnitPortrait, { entity: props.entity, size: portraitPx }),
    barsCol,
  );
}
