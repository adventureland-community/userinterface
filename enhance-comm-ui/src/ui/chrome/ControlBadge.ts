import { paintItemContainerIcon } from "../../lib/gameIcon";
import { getReact, e } from "../../host/react";
import type { EntityLike } from "../../host/globals";
import type { ControlState } from "../../lib/controlState";
import { PIXEL_TEXT, TYPE } from "../../lib/typeScale";
import { activeTheme } from "../../themes";
import {
  controlCooltipHandlers,
  controlCooltipHtml,
  controlCooltipKey,
  dismissControlCooltip,
} from "./controlCooltip";

export type ControlBadgeProps = {
  states: ControlState[];
  /** item_container size (px) — same path as EffectsRow. */
  iconSize?: number;
  /** Tighter padding + smaller label (party chips). */
  compact?: boolean;
  /** Only the icon, to sit inside another badge. */
  bare?: boolean;
  /** Owner entity — fear pools / CC remaining. */
  entity?: EntityLike | null;
  /** Mobs on this unit — fear overflow context. */
  aggroMobs?: EntityLike[];
};

function ControlIcon(props: {
  state: ControlState;
  iconSize: number;
  bare: boolean;
}): any {
  const React = getReact();
  const ref = React.useRef(null);
  const { state, iconSize, bare } = props;

  React.useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    let alive = true;
    const paintStock = () => {
      if (alive) paintItemContainerIcon(el, state.skin, iconSize, { bare });
    };
    const cut = bare ? activeTheme().cutIconUrl : undefined;
    if (cut) {
      cut(state.skin)
        .then((url) => {
          if (!alive) return;
          const img = document.createElement("img");
          img.src = url;
          img.alt = state.label;
          img.style.cssText = `display:block;width:${iconSize}px;height:${iconSize}px;object-fit:contain;image-rendering:pixelated`;
          el.replaceChildren(img);
        })
        .catch(paintStock);
    } else paintStock();
    return () => {
      alive = false;
      el.innerHTML = "";
    };
  }, [state.skin, state.label, iconSize, bare]);

  return e("div", {
    ref,
    className: "comm-ctrl-icon",
    style: {
      position: "relative",
      display: "inline-block",
      flex: "0 0 auto",
      verticalAlign: "top",
      lineHeight: 0,
      pointerEvents: "none",
    },
  });
}

/**
 * Fear / hard-CC pill immediately after the name.
 * Icon + state label; background/border encode severity.
 */
export function ControlBadge(props: ControlBadgeProps): any {
  const React = getReact();
  const {
    states,
    compact = false,
    bare = false,
    entity = null,
    aggroMobs = [],
  } = props;
  if (!states.length) return null;
  const iconSize =
    typeof props.iconSize === "number" && props.iconSize > 0
      ? props.iconSize
      : compact
        ? 16
        : 26;
  // In-bar badges (unit frames) use a small icon — match party-chip chrome
  // so padding does not blow past the fixed HP track height.
  const tight = compact || iconSize <= 18;
  const ownerId = entity && entity.id != null ? String(entity.id) : "anon";

  React.useEffect(() => {
    return () => {
      dismissControlCooltip();
    };
  }, [ownerId]);

  return e(
    "div",
    {
      className: "comm-ctrl-badges is-inline" + (tight ? " is-compact" : ""),
      style: {
        position: "relative",
        display: "inline-flex",
        flexDirection: "row",
        flexWrap: "nowrap",
        alignItems: "center",
        gap: tight ? "3px" : "4px",
        flex: "0 0 auto",
        maxHeight: "100%",
      },
    },
    ...states.map((state) => {
      const key =
        state.kind === "fear" ? `fear-${state.level}` : `cc-${state.id}`;
      const tipKey = controlCooltipKey(ownerId, state);
      const tipHandlers = controlCooltipHandlers(tipKey, () =>
        controlCooltipHtml({ state, entity, aggroMobs }),
      );
      return e(
        "div",
        {
          key,
          className:
            "comm-ctrl-badge" +
            (state.kind === "fear"
              ? ` is-fear is-${state.level}`
              : ` is-hardcc is-${state.id}`) +
            (bare ? " is-bare" : ""),
          onMouseEnter: tipHandlers.onMouseEnter,
          onMouseMove: tipHandlers.onMouseMove,
          onMouseLeave: tipHandlers.onMouseLeave,
          style: {
            display: "inline-flex",
            alignItems: "center",
            gap: tight ? "3px" : "5px",
            flex: "0 0 auto",
            padding: bare ? 0 : tight ? "1px 4px 1px 2px" : "2px 8px 2px 3px",
            boxSizing: "border-box",
            background: bare ? "none" : state.background,
            border: bare ? 0 : `${tight ? 1 : 2}px solid ${state.border}`,
            color: state.color,
            fontSize: tight ? TYPE.micro : TYPE.badge,
            lineHeight: 1,
            ...PIXEL_TEXT,
            cursor: "help",
            pointerEvents: "auto",
            maxHeight: "100%",
          },
        },
        e(ControlIcon, { state, iconSize, bare }),
        bare
          ? null
          : e(
              "span",
              {
                style: {
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: tight ? "5.5em" : "8em",
                },
              },
              state.label,
            ),
      );
    }),
  );
}
