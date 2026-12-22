import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { getHardCcState } from '../../../../lib/controlState';
import {
  controlCooltipHandlers,
  controlCooltipHtml,
  controlCooltipKey,
} from '../../../../ui/chrome/controlCooltip';
import { Portrait, type TPortraitProps } from '../Portrait';

export type TPlateFaceProps = TPortraitProps & {
  color: string;
  /** whose stun, sleep or the like shows on the face */
  entity?: EntityLike;
};

/** A portrait in its slot on a plate; larger than the slot, the head breaks out over the top */
export const PlateFace = ({ color, entity, ...portrait }: TPlateFaceProps) => {
  const status = getHardCcState(entity);
  const tipHandlers = status
    ? controlCooltipHandlers(
        controlCooltipKey(entity?.id != null ? String(entity.id) : 'anon', status),
        () => controlCooltipHtml({ state: status, entity }),
      )
    : undefined;
  return (
    <div
      className={`cow-plate-face ${status ? `is-${status.id}` : ''}`}
      style={{
        '--class-color': status?.border ?? color,
        pointerEvents: status ? 'auto' : undefined,
        cursor: status ? 'help' : undefined,
      }}
      role={status ? 'img' : undefined}
      aria-label={status?.label}
      onMouseEnter={tipHandlers?.onMouseEnter}
      onMouseMove={tipHandlers?.onMouseMove}
      onMouseLeave={tipHandlers?.onMouseLeave}
    >
      <Portrait {...portrait} />
    </div>
  );
};
