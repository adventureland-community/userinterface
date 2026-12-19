import type { EntityLike } from '../../../../host/globals';
import { e, getReact } from '../../../../host/react';
import { characterPortraitHtml, monsterPortraitHtml, type TLook } from '../../helpers/portraitHtml';

export type TPortraitProps = {
  /** a character's looks, or the monster to show */
  look: TLook & Pick<EntityLike, 'mtype'>;
  size: number;
  isFocused?: boolean;
};

/** A character's head and shoulders, or a whole monster, facing its bars */
export const Portrait = ({ look, size, isFocused }: TPortraitProps) => {
  const React = getReact();
  const { mtype, skin, cx, rip } = look;
  // the tick re-renders ten times a second, looks hardly ever change
  const html = React.useMemo(
    () =>
      mtype ? monsterPortraitHtml(mtype, size) : characterPortraitHtml({ skin, cx, rip }, size),
    [mtype, skin, JSON.stringify(cx), rip, size],
  );
  return (
    <div
      className={`cow-portrait ${mtype ? 'is-monster' : ''} ${isFocused ? 'is-focused' : ''}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
