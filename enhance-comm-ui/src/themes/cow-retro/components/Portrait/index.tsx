import type { EntityLike } from '../../../../host/globals';
import { e, getReact } from '../../../../host/react';
import {
  characterPortraitHtml,
  isHumanoid,
  monsterPortraitHtml,
  type TLook,
} from '../../helpers/portraitHtml';

export type TPortraitProps = {
  /** a character's looks, or the monster to show */
  look: TLook & Pick<EntityLike, 'mtype'>;
  size: number;
};

/** Head and shoulders of a character or humanoid monster, or any other monster whole, facing its bars */
export const Portrait = ({ look, size }: TPortraitProps) => {
  const React = getReact();
  const { mtype, cx, rip } = look;
  const isWhole = !!mtype && !isHumanoid(mtype);
  // the client finds a monster's skin by its type
  const skin = mtype ?? look.skin;
  // the tick re-renders ten times a second, looks hardly ever change
  const html = React.useMemo(
    () =>
      isWhole ? monsterPortraitHtml(mtype, size) : characterPortraitHtml({ skin, cx, rip }, size),
    [isWhole, skin, JSON.stringify(cx), rip, size],
  );
  return (
    <div
      className={`cow-portrait ${isWhole ? 'is-monster' : ''}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
