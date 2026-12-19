import { e } from '../../../../host/react';
import { useBarRatio } from '../../hooks/useBarRatio';

export type TStaggerBarProps = {
  value?: number;
  max?: number;
  kind: 'hp' | 'mp' | 'monster';
  height: number;
  width?: string;
  /** px cut from the right end at the bottom */
  cutBottom?: number;
  /** px pinched off the left end's top and bottom */
  taperTop?: number;
  taperBottom?: number;
  /** ticks splitting the bar, 0 for none */
  segments?: number;
  /** the watched character: neon frame and a band of light sliding along */
  isFocused?: boolean;
  /** colour of the frame, black by default */
  frameColor?: string;
  hasLabel?: boolean;
  /** drawn over the fill, inside the frame */
  children?: any;
};

/**
 * A slanted bar with a twin that trails it: a drop snaps the bar and drains a white twin,
 * a gain snaps a faded twin and fills the bar.
 */
export const StaggerBar = ({
  value,
  max,
  kind,
  height,
  width = '100%',
  cutBottom = 6,
  taperTop = 0,
  taperBottom = 0,
  segments = 0,
  isFocused,
  frameColor,
  hasLabel,
  children,
}: TStaggerBarProps) => {
  const { ratio, isRising } = useBarRatio(value, max);

  const className = [
    'cow-stagger-bar',
    `is-${kind}`,
    isRising && 'is-rising',
    isFocused && 'is-focused',
  ]
    .filter(Boolean)
    .join(' ');
  const style = {
    height,
    width,
    '--ratio': ratio,
    '--cut-bottom': `${cutBottom}px`,
    '--taper-top': `${taperTop}px`,
    '--taper-bottom': `${taperBottom}px`,
    ...(frameColor && { '--frame-color': frameColor }),
  };

  return (
    <div className={className} style={style}>
      {/* clip-path drops CSS borders, so the border is the same shape drawn behind */}
      <div className="cow-stagger-bar__frame" />
      <div className="cow-stagger-bar__track">
        <div className="cow-stagger-bar__twin" />
        {/* the glow sits on a wrapper, clip-path would cut it off the fill itself */}
        <div className="cow-stagger-bar__glow">
          <div className="cow-stagger-bar__fill" />
        </div>
        {children}
        {isFocused && <div className="cow-stagger-bar__shimmer" />}
        {segments > 1 && (
          <div
            className="cow-stagger-bar__segments"
            style={{ backgroundSize: `${100 / segments}% 100%` }}
          />
        )}
      </div>
      {hasLabel && !!max && (
        <div className="cow-stagger-bar__label" style={{ right: cutBottom + 4 }}>
          {Math.max(0, Math.round(value ?? 0))}/{max}
        </div>
      )}
    </div>
  );
};
