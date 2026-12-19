import { e } from '../../../../host/react';
import { Portrait, type TPortraitProps } from '../Portrait';

/** A portrait in its slot on a plate; larger than the slot, the head breaks out over the top */
export const PlateFace = ({ color, ...portrait }: TPortraitProps & { color: string }) => (
  <div className="cow-plate-face" style={{ '--class-color': color }}>
    <Portrait {...portrait} />
  </div>
);
