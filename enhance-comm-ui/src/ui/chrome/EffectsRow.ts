import { getReact, e } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { TYPE } from "../../lib/typeScale";
import { useLeavingEffects } from "../hooks/useLeavingEffects";
import { EffectIcon } from "./EffectIcon";
import { EffectsOverflow } from "./EffectsOverflow";
import {
  buildEntityEffects,
  stabilizeEffectOrder,
  type BuiltEffect,
} from "./effectsModel";

export type { BuiltEffect } from "./effectsModel";
export { buildEntityEffects, effectsKey, stabilizeEffectOrder } from "./effectsModel";
export { EffectIcon } from "./EffectIcon";

/** Party / player / target / boss density; item_container outer = size + 2*3 pad. */
const ICON_SIZE = 22;

type EffectsRowProps = {
  entity: EntityLike;
  /** item_container icon size; default matches unit-frame density. */
  iconSize?: number;
  /** Compact party-chip spacing (tighter margin/gap under MP). */
  compact?: boolean;
  /**
   * Sit beside vitals (boss bars) — no top margin / full-width minHeight.
   * Icons stay in one horizontal strip.
   */
  inline?: boolean;
  /**
   * When set (or defaulted in compact), hide overflow behind a +N chip
   * with a tooltip listing the rest — keeps party frames short.
   */
  maxVisible?: number;
};

export function EffectsRow(props: EffectsRowProps): any {
  const React = getReact();
  const lastEffectsRef = React.useRef([] as BuiltEffect[]);
  const emptySinceRef = React.useRef(0);
  const orderIdsRef = React.useRef([] as string[]);

  let effects = buildEntityEffects(props.entity);

  if (effects.length) {
    // First-seen order: existing icons keep their slot; new buffs append at the end.
    // (Sorting by id would insert mid-row when a new id sorts between neighbors.)
    const stabilized = stabilizeEffectOrder(effects, orderIdsRef.current);
    effects = stabilized.effects;
    orderIdsRef.current = stabilized.orderIds;
    lastEffectsRef.current = effects;
    emptySinceRef.current = 0;
  } else if (lastEffectsRef.current.length) {
    // Brief empty `s` during entity replace — keep last row instead of unmount flash.
    if (!emptySinceRef.current) emptySinceRef.current = Date.now();
    if (Date.now() - emptySinceRef.current < 500) {
      effects = lastEffectsRef.current;
    } else {
      lastEffectsRef.current = [];
      orderIdsRef.current = [];
    }
  }

  const entityId = String(props.entity.id);
  const iconSize =
    typeof props.iconSize === "number" && props.iconSize > 0
      ? props.iconSize
      : ICON_SIZE;
  const compact = !!props.compact;
  const inline = !!props.inline;
  const gap = compact || inline ? "3px" : "6px";
  const marginTop = inline ? "0" : compact ? "3px" : "6px";
  const padBottom = inline ? "0" : compact ? "2px" : "4px";
  const minHeight = inline
    ? iconSize
    : iconSize + (compact ? 8 : 14) + 16;
  const maxVisible =
    typeof props.maxVisible === "number"
      ? props.maxVisible
      : compact || inline
        ? 4
        : 0;
  const overflow =
    maxVisible > 0 && effects.length > maxVisible
      ? effects.length - maxVisible
      : 0;
  const shown = useLeavingEffects(
    overflow > 0 ? effects.slice(0, maxVisible) : effects,
  );
  if (!shown.length) return null;
  const hidden = overflow > 0 ? effects.slice(maxVisible) : [];
  const overflowTitle = hidden
    .map((ef) => {
      const label = ef.name || ef.id;
      const kind =
        ef.type === "skill" ? "skill" : ef.debuff ? "debuff" : "buff";
      return `${label} (${kind})`;
    })
    .join("\n");

  return e(
    "div",
    {
      // Do NOT key by effects list — that remounts every icon when one buff
      // is added/removed. EffectIcon keys already identity each buff.
      className:
        "comm-fx-row" +
        (compact ? " is-compact" : "") +
        (inline ? " is-inline" : ""),
      "data-ecu-tour": "buff-icons",
      style: {
        display: "flex",
        flexDirection: "row",
        marginTop,
        gap,
        flexWrap:
          inline || (compact && maxVisible > 0) ? "nowrap" : "wrap",
        alignItems: "center",
        width: inline ? "auto" : "100%",
        flex: inline ? "0 0 auto" : undefined,
        minWidth: 0,
        minHeight,
        paddingBottom: padBottom,
        boxSizing: "border-box",
        pointerEvents: "none",
        overflow:
          inline || (compact && maxVisible > 0) ? "hidden" : "visible",
      },
    },
    ...shown.map(({ effect: ef, leftAt }) => {
      const hostClass = `comm-fx-${entityId}-${ef.id}`.replace(
        /[^a-zA-Z0-9_\-]/g,
        "_",
      );
      return e(EffectIcon, {
        key: `${entityId}-${ef.id}`,
        effect: ef,
        hostClass,
        entity: props.entity,
        iconSize,
        hideRemainLabel: inline,
        bareIcon: inline,
        isLeaving: leftAt != null,
      });
    }),
    e(EffectsOverflow, {
      key: `${entityId}-overflow`,
      title: overflowTitle,
      hiddenCount: overflow,
      effects: effects.map((ef) => ({ ...ef, entity: props.entity })),
      iconSize,
      fontSize: compact ? TYPE.badge : TYPE.secondary,
    }),
  );
}
