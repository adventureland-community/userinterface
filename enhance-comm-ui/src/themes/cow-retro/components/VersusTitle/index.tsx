import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import type { TLook } from '../../helpers/portraitHtml';
import { PlateFace } from '../PlateFace';

export type TVersusTitleProps = { entity: EntityLike; watching: EntityLike };

const PORTRAIT_SIZE = 56;

const Face = ({ entity }: { entity: EntityLike }) => {
  const { skin, cx, rip } = entity as EntityLike & TLook;
  return (
    <PlateFace
      look={{ skin, cx, rip }}
      size={PORTRAIT_SIZE}
      color={resolveClassColor(entity.ctype)}
    />
  );
};

/** The shown character against the watched one, face to face */
export const VersusTitle = ({ entity, watching }: TVersusTitleProps) => (
  <div className="cow-versus">
    <div className="cow-versus__plate">
      <Face entity={entity} />
      <span className="cow-versus__word">VS</span>
      <Face entity={watching} />
    </div>
    <span className="cow-versus__name" style={{ color: resolveClassColor(watching.ctype) }}>
      {watching.name || watching.id}
    </span>
  </div>
);
