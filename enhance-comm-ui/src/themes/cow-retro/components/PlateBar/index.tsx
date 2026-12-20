import { e } from '../../../../host/react';
import { useBarSlide } from '../../hooks/useBarSlide';

export type TPlateBarProps = {
  kind: 'hp' | 'mp' | 'xp' | 'monster';
  value?: number;
  max?: number;
  hasLabel?: boolean;
  /** drawn over the fill */
  children?: any;
};

/** Damage or a heal still in the air, over an HP bar */
export const HpGhost = ({ kind, start, width }: { kind: string; start: number; width: number }) =>
  width > 0 && (
    <div
      className={`cow-plate-bar__ghost is-${kind}`}
      style={{ left: `${start * 100}%`, width: `${width * 100}%` }}
    />
  );

/**
 * A bar on a slanted plate, which gives it its lean. The fill snaps; a sliver as wide as the loss
 * or gain then shrinks over it. Only that sliver moves, so every bar in a fight can have one.
 */
export const PlateBar = ({ kind, value, max, hasLabel, children }: TPlateBarProps) => {
  const { ratio, from, startedAt } = useBarSlide(value, max);
  return (
    <div className={`cow-plate-bar is-${kind}`}>
      {/* rounded, so a change too small to see touches nothing */}
      <div className="cow-plate-bar__fill" style={{ transform: `scaleX(${ratio.toFixed(3)})` }} />
      {from !== ratio && (
        <div
          // a new element starts the animation over
          key={startedAt}
          className={`cow-plate-bar__slide is-${from > ratio ? 'loss' : 'gain'}`}
          style={{
            left: `${Math.min(from, ratio) * 100}%`,
            width: `${Math.abs(from - ratio) * 100}%`,
          }}
        />
      )}
      {children}
      {hasLabel && !!max && (
        <div className="cow-plate-bar__label">
          {Math.max(0, Math.round(value ?? 0))}/{max}
        </div>
      )}
    </div>
  );
};
