import type { EntityLike } from '../../../../host/globals';
import { e, getReact } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import { characterDollHtml } from '../../helpers/portraitHtml';
import { weaponHtml } from '../../helpers/weaponHtml';

export type TCharacterDollProps = { entity: EntityLike };

const SCALE = 4;

/** The whole character in its cosmetics, weapons in hand, on a stage in its class's colour */
export const CharacterDoll = ({ entity }: TCharacterDollProps) => {
  const React = getReact();
  const { skin, cx, rip, slots, ctype } = entity;
  const { mainhand, offhand } = slots ?? {};
  // the tick re-renders ten times a second, looks hardly ever change
  const html = React.useMemo(() => {
    const body = characterDollHtml({ skin, cx, rip }, SCALE);
    const isArmed = body && !rip;
    const weapons = isArmed
      ? weaponHtml(mainhand, true, SCALE) + weaponHtml(offhand, false, SCALE)
      : '';
    return weapons + body;
  }, [skin, JSON.stringify(cx), rip, JSON.stringify([mainhand, offhand])]);
  if (!html) return null;
  return (
    <div
      className="cow-doll"
      aria-hidden="true"
      style={{ '--doll-color': resolveClassColor(ctype, '#888888') }}
    >
      <div className="cow-doll__figure" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
};
