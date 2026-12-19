import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { HpThresholdMarkChip } from '../../../../ui/chrome/HpThresholdMarkChip';
import { hpGhostSpans, type VitalsColumnProps } from '../../../../ui/chrome/VitalsColumn';
import { NameRow } from '../NameRow';
import { Portrait } from '../Portrait';
import { StaggerBar } from '../StaggerBar';

const SIZE = {
  full: {
    portrait: 72,
    hp: 20,
    hpCut: 6,
    hpTaper: 8,
    mp: 16,
    mpCut: 5,
    mpTaper: 6,
    mpWidth: '65%',
  },
  compact: {
    portrait: 56,
    hp: 15,
    hpCut: 4.5,
    hpTaper: 6,
    mp: 12,
    mpCut: 4.5,
    mpTaper: 4,
    mpWidth: '75%',
  },
};

const BOSS_PORTRAIT = 44;

const HpGhost = ({ kind, start, width }: { kind: string; start: number; width: number }) =>
  width > 0 && (
    <div
      className={`cow-stagger-bar__ghost is-${kind}`}
      style={{ left: `${start * 100}%`, width: `${width * 100}%` }}
    />
  );

/** Portrait left, then a leaning column: name row above one HP / MP trapezium */
export const UnitVitals = (props: VitalsColumnProps) => {
  const { hp, maxHp, mp, maxMp, showMp = true, hpThresholdMarks = [], onClick, children } = props;
  const { isCompact, isFocused, frameColor } = props;
  // threat rows pass no entity: just a name over the bars
  const entity = props.entity as
    (EntityLike & { skin?: string; cx?: any; rip?: boolean }) | undefined;
  const isMonster = entity?.type === 'monster';
  // boss bars stack, and have no MP
  const isBoss = isMonster && !isCompact && !showMp;
  const size = SIZE[isCompact ? 'compact' : 'full'];
  const ghosts = hpGhostSpans(props);

  const className = [
    'cow-unit-vitals',
    isCompact && 'is-compact',
    // a bar that wide would lean out of its window
    isBoss && 'is-level',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className}>
      {entity && (
        <Portrait
          look={{
            mtype: isMonster ? entity.mtype : undefined,
            skin: entity.skin,
            cx: entity.cx,
            rip: !!entity.rip,
          }}
          size={props.portraitSize ?? (isBoss ? BOSS_PORTRAIT : size.portrait)}
          isFocused={isFocused}
        />
      )}
      <div className="cow-unit-vitals__column">
        <NameRow
          ctype={entity?.ctype}
          level={entity?.level}
          isCompact={isCompact}
          onClick={onClick}
        >
          {children}
        </NameRow>
        <div className="cow-unit-vitals__hp">
          <StaggerBar
            kind={isMonster ? 'monster' : 'hp'}
            value={hp}
            max={maxHp}
            height={size.hp}
            cutBottom={size.hpCut}
            taperTop={size.hpTaper}
            segments={isCompact ? 0 : 10}
            hasLabel={!isCompact}
            isFocused={isFocused}
            frameColor={frameColor}
          >
            <HpGhost kind="damage" start={ghosts.damageStart} width={ghosts.damageWidth} />
            <HpGhost kind="heal" start={ghosts.healStart} width={ghosts.healWidth} />
          </StaggerBar>
          {hpThresholdMarks.map((mark) => (
            <HpThresholdMarkChip key={mark.key} mark={mark} />
          ))}
        </div>
        {showMp && !!maxMp && (
          <div className="cow-unit-vitals__mp">
            <StaggerBar
              kind="mp"
              value={mp}
              max={maxMp}
              height={size.mp}
              width={size.mpWidth}
              cutBottom={size.mpCut}
              taperBottom={size.mpTaper}
              hasLabel={!isCompact}
              isFocused={isFocused}
              frameColor={frameColor}
            />
          </div>
        )}
      </div>
    </div>
  );
};
