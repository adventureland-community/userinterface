import { e } from "../../host/react";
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
  const { entity, size = 38 } = props;
  const isMonster = entity.type === "monster";
  const mtype = isMonster ? entity.mtype : undefined;
  const isHumanoidMob = !!mtype && isHumanoid(mtype);

  const html =
    mtype && !isHumanoidMob
      ? monsterPortraitHtml(mtype, size)
      : characterPortraitHtml(
          {
            skin: isHumanoidMob ? mtype : entity.skin,
            cx: entity.cx,
            rip: !!entity.rip,
          },
          size,
        );

  if (!html) return null;

  const accent = resolveClassColor(entity.ctype, "#5b5e66");

  return e("div", {
    className: "ecu-unit-portrait",
    style: {
      flex: "0 0 auto",
      width: `${size}px`,
      height: `${size}px`,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      alignItems: mtype && !isHumanoidMob ? "flex-end" : "flex-start",
      justifyContent: "center",
      background: "rgba(0, 0, 0, 0.7)",
      border: `1px solid ${accent}`,
      borderRadius: "2px",
      boxSizing: "border-box",
      pointerEvents: "none",
    },
    dangerouslySetInnerHTML: { __html: html },
  });
}
