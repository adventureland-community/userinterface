import { getReact, getReactDOM, e } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import { PIXEL_TEXT } from "../../lib/typeScale";
import { activeTheme } from "../../themes";
import { useLeavingEffects } from "../hooks/useLeavingEffects";
import { ensureCooltipCss } from "./cooltip";
import { EffectIcon } from "./EffectIcon";
import type { BuiltEffect } from "./effectsModel";

type OwnedEffect = BuiltEffect & { entity: EntityLike };

const TIP_ICON_SIZE = 22;
/** Time to cross the gap between the chip and its tip. */
const TIP_CLOSE_MS = 150;

const stopPropagation = (ev: any) => ev.stopPropagation();

/** Every effect of the row with its time, buffs first; opens towards the middle of the screen. */
function EffectsTip(props: {
  effects: OwnedEffect[];
  anchor: DOMRect;
  tipRef: { current: HTMLElement | null };
}): any {
  const { effects, anchor, tipRef } = props;
  const shown = useLeavingEffects(effects);
  const isLow = anchor.top > window.innerHeight / 2;
  const isRight = anchor.left > window.innerWidth / 2;
  const groups = [
    { title: "Buffs", list: shown.filter(({ effect }) => !effect.debuff) },
    { title: "Debuffs", list: shown.filter(({ effect }) => effect.debuff) },
  ].filter(({ list }) => list.length);

  return e(
    "div",
    {
      ref: tipRef,
      className: "ecu-cooltip is-open comm-fx-tip",
      role: "tooltip",
      // React passes a portal's events on to the row's panel, which would select or drag.
      onClick: stopPropagation,
      onMouseDown: stopPropagation,
      onPointerDown: stopPropagation,
      style: {
        [isLow ? "bottom" : "top"]: isLow
          ? window.innerHeight - anchor.top + 8
          : anchor.bottom + 8,
        [isRight ? "right" : "left"]: isRight
          ? window.innerWidth - anchor.right
          : anchor.left,
      },
    },
    ...groups.map(({ title, list }) =>
      e(
        "section",
        { key: title },
        e("h4", {}, title),
        e(
          "div",
          { className: "comm-fx-tip__icons" },
          ...list.map(({ effect, leftAt }) =>
            e(EffectIcon, {
              key: effect.id,
              effect,
              hostClass: `comm-fx-tip-${effect.entity.id}-${effect.id}`.replace(
                /[^a-zA-Z0-9_\-]/g,
                "_",
              ),
              entity: effect.entity,
              iconSize: TIP_ICON_SIZE,
              isLeaving: leftAt != null,
            }),
          ),
        ),
      ),
    ),
  );
}

/**
 * The +N behind a row of effect icons, if any are hidden. Rows always render it, as an open tip
 * outlives the chip: effects run out and come back all the time. ECU lists the rest in a plain title, themes show them all.
 */
export function EffectsOverflow(props: {
  title: string;
  hiddenCount: number;
  /** The whole row, hidden or not. */
  effects: OwnedEffect[];
  iconSize: number;
  fontSize: string;
}): any {
  const React = getReact();
  const themed = !!activeTheme().UnitVitals;
  const { title, hiddenCount, effects, iconSize, fontSize } = props;
  const [anchor, setAnchor] = React.useState(null as DOMRect | null);
  const tipRef = React.useRef(null as HTMLElement | null);

  // Open while the mouse is on the tip or where the chip was: that may be gone, or have moved.
  React.useEffect(() => {
    if (!anchor) return undefined;
    let closeTimer = 0;
    const onMouseMove = (ev: MouseEvent) => {
      const isInside =
        tipRef.current?.contains(ev.target as Node) ||
        (ev.clientX >= anchor.left &&
          ev.clientX <= anchor.right &&
          ev.clientY >= anchor.top &&
          ev.clientY <= anchor.bottom);
      if (isInside) {
        window.clearTimeout(closeTimer);
        closeTimer = 0;
      } else if (!closeTimer) {
        closeTimer = window.setTimeout(() => setAnchor(null), TIP_CLOSE_MS);
      }
    };
    const root = document.documentElement;
    document.addEventListener("mousemove", onMouseMove, true);
    root.addEventListener("mouseleave", onMouseMove);
    return () => {
      window.clearTimeout(closeTimer);
      document.removeEventListener("mousemove", onMouseMove, true);
      root.removeEventListener("mouseleave", onMouseMove);
    };
  }, [anchor]);

  const chip = e(
    "div",
    {
      className: "comm-fx-overflow",
      ...(themed
        ? {
            "aria-label": title,
            onMouseEnter: (ev: any) => {
              ensureCooltipCss();
              setAnchor(ev.currentTarget.getBoundingClientRect());
            },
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
    `+${hiddenCount}`,
  );

  return e(
    React.Fragment,
    null,
    hiddenCount > 0 ? chip : null,
    themed && anchor
      ? getReactDOM().createPortal(
          e(EffectsTip, { effects, anchor, tipRef }),
          document.body,
        )
      : null,
  );
}
