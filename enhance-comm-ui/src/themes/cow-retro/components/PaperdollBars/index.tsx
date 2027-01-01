import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import { formatCompactNumber } from '../../../../lib/format';
import type { TLook } from '../../helpers/portraitHtml';
import { HealPluses } from '../HealPluses';
import { PlateBar } from '../PlateBar';
import { PlateFace } from '../PlateFace';

export type TPaperdollBarsProps = {
  entity: EntityLike;
  /** of a player whose level has one */
  maxXp?: number;
};

// the head breaks out over the plate's top edge
const PORTRAIT_SIZE = { character: 124, monster: 84 };
const MONSTER_FACE_COLOR = '#5b5e66';

/** The unit frames' plate: the face, MP set into HP, and XP along its foot */
export const PaperdollBars = ({ entity, maxXp }: TPaperdollBarsProps) => {
  const { hp, max_hp: maxHp, mp, max_mp: maxMp, xp } = entity;
  const { skin, cx, rip } = entity as EntityLike & TLook;
  const isMonster = entity.type === 'monster';
  const hasXp = xp != null && !!maxXp;
  const className = [
    'cow-unit-vitals cow-paperdoll-bars',
    isMonster && 'is-monster',
    !maxMp && 'has-no-mp',
    !hasXp && 'has-no-xp',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className}>
      <div className="cow-unit-vitals__plate">
        <PlateFace
          entity={entity}
          look={{ mtype: isMonster ? entity.mtype : undefined, skin, cx, rip }}
          size={PORTRAIT_SIZE[isMonster ? 'monster' : 'character']}
          color={resolveClassColor(entity.ctype, MONSTER_FACE_COLOR)}
        />
        <div className="cow-paperdoll-bars__stack">
          <div className="cow-unit-vitals__bars">
            <div className="cow-unit-vitals__hp">
              <PlateBar kind={isMonster ? 'monster' : 'hp'} value={hp} max={maxHp} hasLabel />
            </div>
            {!!maxMp && <PlateBar kind="mp" value={mp} max={maxMp} hasLabel />}
            {!isMonster && <HealPluses id={String(entity.id)} />}
          </div>
          {hasXp && (
            <PlateBar kind="xp" value={xp} max={maxXp}>
              <div className="cow-plate-bar__label">
                XP {formatCompactNumber(xp)} / {formatCompactNumber(maxXp)}
              </div>
            </PlateBar>
          )}
        </div>
      </div>
    </div>
  );
};
