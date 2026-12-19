import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import type { TCharacterHudProps } from '../../../types';
import { useBarRatio } from '../../hooks/useBarRatio';
import { Portrait } from '../Portrait';

// larger than the slot: the head breaks out over the plate's top edge
const PORTRAIT_SIZE = { focused: 112, idle: 70 };

type TPlateBarProps = { kind: 'hp' | 'mp'; value?: number; max?: number };

const PlateBar = ({ kind, value, max }: TPlateBarProps) => {
  const { ratio, isRising } = useBarRatio(value, max);
  return (
    <div
      className={`cow-plate-bar is-${kind} ${isRising ? 'is-rising' : ''}`}
      style={{ '--ratio': ratio }}
    >
      <div className="cow-plate-bar__twin" />
      <div className="cow-plate-bar__fill" />
    </div>
  );
};

/**
 * One slot of the squad plate, as in Zenless Zone Zero: slots join into a single slanted black
 * plate. The watched character's is wider, with a foot for its numbers.
 */
export const CharacterHud = ({
  character,
  entity,
  isFocused,
  isFirst,
  isLast,
}: TCharacterHudProps) => {
  const className = [
    'cow-character-hud',
    isFocused && 'is-focused',
    isFirst && 'is-first',
    isLast && 'is-last',
    // empty bars, never a guess
    !entity && 'is-unseen',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className}>
      <div className="cow-character-hud__title">
        <span
          className="cow-character-hud__name"
          style={{ color: resolveClassColor(character.ctype) }}
        >
          {character.name}
        </span>
        <span>Lv {entity?.level ?? character.level ?? '?'}</span>
        <span
          className={`cow-character-hud__server ${character.isOnOtherServer ? 'is-other' : ''}`}
        >
          {character.server}
        </span>
      </div>
      <div className="cow-character-hud__plate">
        {isFocused && <div className="cow-character-hud__foot" />}
        <div
          className="cow-character-hud__face"
          style={{ '--class-color': resolveClassColor(character.ctype) }}
        >
          <Portrait look={character} size={PORTRAIT_SIZE[isFocused ? 'focused' : 'idle']} />
        </div>
        <div className="cow-character-hud__bars">
          <PlateBar kind="hp" value={entity?.hp} max={entity?.max_hp} />
          <PlateBar kind="mp" value={entity?.mp} max={entity?.max_mp} />
          {isFocused && entity && (
            <div className="cow-character-hud__numbers">
              {Math.max(0, Math.round(entity.hp ?? 0))} / {entity.max_hp}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
