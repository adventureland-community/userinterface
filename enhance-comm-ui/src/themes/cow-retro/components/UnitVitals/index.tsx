import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import { HpThresholdMarkChip } from '../../../../ui/chrome/HpThresholdMarkChip';
import { hpGhostSpans, type VitalsColumnProps } from '../../../../ui/chrome/VitalsColumn';
import { GainPluses } from '../GainPluses';
import { NameRow } from '../NameRow';
import { PlateBar } from '../PlateBar';
import { PlateFace } from '../PlateFace';

const PORTRAIT_SIZE = { full: 78, compact: 56, boss: 72 };
const MONSTER_FACE_COLOR = '#5b5e66';

const HpGhost = ({ kind, start, width }: { kind: string; start: number; width: number }) =>
  width > 0 && (
    <div
      className={`cow-plate-bar__ghost is-${kind}`}
      style={{ left: `${start * 100}%`, width: `${width * 100}%` }}
    />
  );

const CROSSHAIR = 'M8 3a5 5 0 1 0 0 10a5 5 0 1 0 0-10M8 0v5M8 11v5M0 8h5M11 8h5';

/** Crosshair, arrow and name, in the colour of the target's class */
const TargetLine = ({ name, ctype }: { name: string; ctype?: string }) => (
  <div className="cow-unit-vitals__target" style={{ color: resolveClassColor(ctype, '#f4f4f4') }}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={CROSSHAIR} stroke="var(--cow-ink)" strokeWidth="5" />
      <path d={CROSSHAIR} stroke="currentColor" strokeWidth="2" />
    </svg>
    → {name}
  </div>
);

/** A name row over the character strip's plate: portrait, HP and MP on slanted black */
export const UnitVitals = (props: VitalsColumnProps) => {
  const { hp, maxHp, mp, maxMp, showMp = true, hpThresholdMarks = [], onClick, children } = props;
  const { isCompact, isBoss, isFocused, frameColor } = props;
  // threat rows pass no entity: just a name over the bars
  const entity = props.entity as
    (EntityLike & { skin?: string; cx?: any; rip?: boolean }) | undefined;
  const isMonster = entity?.type === 'monster';
  const hasMp = showMp && !!maxMp;
  const variant = isCompact ? 'compact' : isBoss ? 'boss' : 'full';
  const ghosts = hpGhostSpans(props);

  const className = [
    'cow-unit-vitals',
    `is-${variant}`,
    entity && 'has-face',
    !hasMp && 'has-no-mp',
    isFocused && 'is-watched',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className} style={frameColor && { '--frame-color': frameColor }}>
      <NameRow
        ctype={entity?.ctype}
        level={entity?.level}
        isCompact={isCompact}
        onClick={onClick}
      >
        {children}
      </NameRow>
      <div className="cow-unit-vitals__plate">
        {entity && (
          <PlateFace
            entity={entity}
            look={{
              mtype: isMonster ? entity.mtype : undefined,
              skin: entity.skin,
              cx: entity.cx,
              rip: !!entity.rip,
            }}
            size={props.portraitSize ?? PORTRAIT_SIZE[variant]}
            color={resolveClassColor(entity.ctype, MONSTER_FACE_COLOR)}
          />
        )}
        <div className="cow-unit-vitals__bars">
          <div className="cow-unit-vitals__hp">
            <PlateBar
              kind={isMonster ? 'monster' : 'hp'}
              value={hp}
              max={maxHp}
              hasLabel={!isCompact}
            >
              <HpGhost kind="damage" start={ghosts.damageStart} width={ghosts.damageWidth} />
              <HpGhost kind="heal" start={ghosts.healStart} width={ghosts.healWidth} />
            </PlateBar>
            {hpThresholdMarks.map((mark) => (
              <HpThresholdMarkChip key={mark.key} mark={mark} />
            ))}
          </div>
          {hasMp && <PlateBar kind="mp" value={mp} max={maxMp} hasLabel={!isCompact} />}
          {entity?.type === 'character' && <GainPluses hp={hp} max_hp={maxHp} mp={mp} max_mp={maxMp} />}
        </div>
      </div>
      {isBoss && (
        <div className="cow-unit-vitals__below">
          {props.effects}
          {props.target && <TargetLine {...props.target} />}
        </div>
      )}
    </div>
  );
};
