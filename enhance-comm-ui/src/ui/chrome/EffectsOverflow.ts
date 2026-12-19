import { getReact, e } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { PIXEL_TEXT } from "../../lib/typeScale";
import { activeTheme } from "../../themes";
import { cooltipHandlers, dismissCooltip, refreshCooltip } from "./cooltip";
import { effectListCooltipHtml } from "./effectCooltip";
import type { BuiltEffect } from "./effectsModel";

/** The +N behind a row of effect icons. ECU lists the rest in a plain title, themes in a cooltip. */
export function EffectsOverflow(props: {
  tipKey: string;
  title: string;
  hidden: (BuiltEffect & { entity: EntityLike })[];
  iconSize: number;
  fontSize: string;
  /** Name whom each effect is on (shared party strip). */
  showOwner?: boolean;
}): any {
  const React = getReact();
  const themed = !!activeTheme().UnitVitals;
  const { tipKey, title, hidden, iconSize, fontSize } = props;
  const propsRef = React.useRef(props);
  propsRef.current = props;

  // An open cooltip follows every update of the row.
  React.useEffect(() => refreshCooltip(tipKey));
  React.useEffect(() => () => dismissCooltip(tipKey), [tipKey]);

  return e(
    "div",
    {
      className: "comm-fx-overflow",
      ...(themed
        ? {
            "aria-label": title,
            ...cooltipHandlers(tipKey, () =>
              effectListCooltipHtml(
                propsRef.current.hidden,
                propsRef.current.showOwner,
              ),
            ),
          }
        : { title }),
      style: {
        flex: "0 0 auto",
        minWidth: `${Math.max(22, iconSize - 4)}px`,
        height: `${iconSize}px`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(20,20,20,0.9)",
        border: "1px solid #555",
        color: "#ccc",
        fontSize,
        lineHeight: 1,
        ...PIXEL_TEXT,
        cursor: themed ? "help" : "default",
        boxSizing: "border-box",
        pointerEvents: "auto",
      },
    },
    `+${hidden.length}`,
  );
}
