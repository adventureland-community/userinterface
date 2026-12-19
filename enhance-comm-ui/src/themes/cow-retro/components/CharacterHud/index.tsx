import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import type { TCharacterHudProps } from '../../../types';
import { HealPluses } from '../HealPluses';
import { PlateBar } from '../PlateBar';
import { PlateFace } from '../PlateFace';

// larger than the slot: the head breaks out over the plate's top edge
const PORTRAIT_SIZE = { focused: 112, idle: 70 };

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
      </div>
      <div className="cow-character-hud__plate">
        {isFocused && <div className="cow-character-hud__foot" />}
        <PlateFace
          entity={entity}
          look={character}
          size={PORTRAIT_SIZE[isFocused ? 'focused' : 'idle']}
          color={resolveClassColor(character.ctype)}
        />
        <div className="cow-character-hud__bars">
          {entity && <PlateBar kind="hp" value={entity.hp} max={entity.max_hp} />}
          {entity && <PlateBar kind="mp" value={entity.mp} max={entity.max_mp} />}
          {entity && <HealPluses id={String(entity.id)} />}
          {/* out of sight: empty bars or a grey face would look dead */}
          {!entity && <div className="cow-character-hud__missing">Missing</div>}
          {isFocused && entity && (
            <div className="cow-character-hud__numbers">
              {Math.max(0, Math.round(entity.hp ?? 0))} / {entity.max_hp}
            </div>
          )}
        </div>
        <div className="cow-character-hud__where">
          <span>Lv {entity?.level ?? character.level ?? '?'}</span>
          <span
            className={`cow-character-hud__server ${character.isOnOtherServer ? 'is-other' : ''}`}
          >
            {character.server}
          </span>
        </div>
      </div>
    </div>
  );
};
