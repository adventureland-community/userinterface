import { e, getReact } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { resolveClassColor } from "../../lib/colors";
import { getHardCcState } from "../../lib/controlState";
import {
  characterPortraitHtml,
  isHumanoid,
  monsterPortraitHtml,
} from "../../themes/cow-retro/helpers/portraitHtml";
import {
  controlCooltipHandlers,
  controlCooltipHtml,
  controlCooltipKey,
} from "./controlCooltip";

export type UnitPortraitProps = {
  entity: EntityLike & { skin?: string; cx?: any; rip?: boolean };
  size?: number;
};

const CC_FILTER: Record<string, string> = {
  stoned: "grayscale(1) sepia(0.35) contrast(0.8)",
  deepfreezed: "grayscale(1) sepia(1) hue-rotate(165deg) saturate(2.5) brightness(1.15)",
  sleeping: "brightness(0.6)",
};

const CC_OVERLAY: Record<string, { text: string; color: string; top: string }> = {
  stunned: { text: "★★★", color: "#ffd83d", top: "2px" },
  sleeping: { text: "zZ", color: "#d0d8e8", top: "2px" },
};

/**
 * Shared base portrait for unit frames (default ECU and any theme without its own portrait chrome).
 * Renders character head-and-shoulders or monster sprite via the game's `sprite()`,
 * with hard-CC visual states (stone, frost, stars, Zs, halo) and hover tooltip.
 */
export function UnitPortrait(props: UnitPortraitProps): any {
  const React = getReact();
  const { entity, size = 38 } = props;
  const isMonster = entity.type === "monster";
  const mtype = isMonster ? entity.mtype : undefined;
  const isWhole = !!mtype && !isHumanoid(mtype);
  const skin = mtype ?? entity.skin;
  const cxKey = entity.cx ? JSON.stringify(entity.cx) : "";
  const rip = !!entity.rip;
  const status = getHardCcState(entity);

  const drawSize = isWhole ? size : Math.round(size * 1.15);
  const html = React.useMemo(
    () =>
      isWhole
        ? monsterPortraitHtml(mtype!, size)
        : characterPortraitHtml({ skin, cx: entity.cx, rip }, drawSize),
    [isWhole, mtype, skin, cxKey, rip, size, drawSize],
  );

  if (!html) return null;

  const accent = status?.border ?? resolveClassColor(entity.ctype, "#5b5e66");
  const filter = status ? CC_FILTER[status.id] : undefined;
  const overlay = status ? CC_OVERLAY[status.id] : undefined;
  const tipHandlers = status
    ? controlCooltipHandlers(
        controlCooltipKey(entity.id != null ? String(entity.id) : "anon", status),
        () => controlCooltipHtml({ state: status, entity }),
      )
    : undefined;

  return e(
    "div",
    {
      className:
        "ecu-unit-portrait" +
        (isWhole ? " is-monster" : "") +
        (status ? ` is-${status.id}` : ""),
      role: status ? "img" : undefined,
      "aria-label": status?.label,
      onMouseEnter: tipHandlers?.onMouseEnter,
      onMouseMove: tipHandlers?.onMouseMove,
      onMouseLeave: tipHandlers?.onMouseLeave,
      style: {
        flex: "0 0 auto",
        width: `${size}px`,
        height: `${size}px`,
        position: "relative",
        overflow: "hidden",
        lineHeight: 0,
        imageRendering: "pixelated",
        display: "block",
        background:
          status?.id === "fingered"
            ? "radial-gradient(circle at 50% 60%, #d9b3ff 25%, #8f4dff 65%, rgba(0,0,0,0.85))"
            : `linear-gradient(160deg, ${accent}55, rgba(0, 0, 0, 0.8) 75%)`,
        border: `1px solid ${accent}`,
        borderRadius: "2px",
        boxSizing: "border-box",
        pointerEvents: status ? "auto" : "none",
        cursor: status ? "help" : undefined,
      },
    },
    e("div", {
      style: {
        position: "absolute",
        ...(isWhole
          ? {
              inset: 0,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }
          : {
              top: rip ? "0px" : `${-Math.round(size * 0.28)}px`,
              left: "50%",
              transform: "translateX(-50%)",
            }),
        filter,
      },
      dangerouslySetInnerHTML: { __html: html },
    }),
    overlay
      ? e(
          "span",
          {
            style: {
              position: "absolute",
              top: overlay.top,
              left: 0,
              right: 0,
              textAlign: "center",
              fontSize: `${Math.max(9, Math.round(size * 0.28))}px`,
              lineHeight: 1,
              color: overlay.color,
              textShadow: "0 1px 2px #000, 0 0 3px #000",
              pointerEvents: "none",
            },
          },
          overlay.text,
        )
      : null,
  );
}
