import { e } from '../../../../host/react';
import { useBarRatio } from '../../hooks/useBarRatio';

export type TPlateBarProps = {
  kind: 'hp' | 'mp' | 'monster';
  value?: number;
  max?: number;
  hasLabel?: boolean;
  hasTrail?: boolean;
  /** drawn over the fill */
  children?: any;
};

/**
 * A bar on a slanted plate, which gives it its lean. With `hasTrail` a twin trails it: a drop snaps
 * the bar and drains a white twin, a gain snaps a faded twin and fills the bar. Only a few bars at
 * a time may have one: a fight moves them all the time, and each costs frames while it moves.
 */
export const PlateBar = ({
  kind,
  value,
  max,
  hasLabel,
  hasTrail,
  children,
}: TPlateBarProps) => {
  const { ratio, isRising } = useBarRatio(value, max);
  // rounded, so a change too small to see touches nothing
  const style = { transform: `scaleX(${ratio.toFixed(3)})` };
  return (
    <div
      className={`cow-plate-bar is-${kind} ${hasTrail ? 'has-trail' : ''} ${isRising ? 'is-rising' : ''}`}
    >
      {hasTrail && <div className="cow-plate-bar__twin" style={style} />}
      <div className="cow-plate-bar__fill" style={style} />
      {children}
      {hasLabel && !!max && (
        <div className="cow-plate-bar__label">
          {Math.max(0, Math.round(value ?? 0))}/{max}
        </div>
      )}
    </div>
  );
};
