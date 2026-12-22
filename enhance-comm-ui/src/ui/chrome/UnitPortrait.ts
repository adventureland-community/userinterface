import { e, getReact } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { resolveClassColor } from "../../lib/colors";
import {
  characterPortraitHtml,
  isHumanoid,
  monsterPortraitHtml,
} from "../../themes/cow-retro/helpers/portraitHtml";

export type UnitPortraitProps = {
  entity: EntityLike & { skin?: string; cx?: any; rip?: boolean };
  size?: number;
};

/**
 * Shared base portrait for unit frames (default ECU and any theme without its own portrait chrome).
 * Renders character head-and-shoulders or monster sprite via the game's `sprite()`.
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

  const html = React.useMemo(
    () =>
      isWhole
        ? monsterPortraitHtml(mtype!, size)
        : characterPortraitHtml({ skin, cx: entity.cx, rip }, size),
    [isWhole, mtype, skin, cxKey, rip, size],
  );

  if (!html) return null;

  const accent = resolveClassColor(entity.ctype, "#5b5e66");

  return e("div", {
    className: `ecu-unit-portrait${isWhole ? " is-monster" : ""}`,
    style: {
      flex: "0 0 auto",
      width: `${size}px`,
      height: `${size}px`,
      position: "relative",
      overflow: "hidden",
      lineHeight: 0,
      imageRendering: "pixelated",
      ...(isWhole
        ? {
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }
        : { display: "block" }),
      background: `linear-gradient(160deg, ${accent}55, rgba(0, 0, 0, 0.8) 75%)`,
      border: `1px solid ${accent}`,
      borderRadius: "2px",
      boxSizing: "border-box",
      pointerEvents: "none",
    },
    dangerouslySetInnerHTML: { __html: html },
  });
}
