import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { getHardCcState } from '../../../../lib/controlState';
import { Portrait, type TPortraitProps } from '../Portrait';

export type TPlateFaceProps = TPortraitProps & {
  color: string;
  /** whose stun, sleep or the like shows on the face */
  entity?: EntityLike;
};

/** A portrait in its slot on a plate; larger than the slot, the head breaks out over the top */
export const PlateFace = ({ color, entity, ...portrait }: TPlateFaceProps) => {
  const status = getHardCcState(entity);
  return (
    <div
      className={`cow-plate-face ${status ? `is-${status.id}` : ''}`}
      style={{ '--class-color': status?.border ?? color }}
      role={status ? 'img' : undefined}
      aria-label={status?.label}
    >
      <Portrait {...portrait} />
    </div>
  );
};
