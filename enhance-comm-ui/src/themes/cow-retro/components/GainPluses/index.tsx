import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { useBarSlide } from '../../hooks/useBarSlide';
import { useGainPluses } from '../../hooks/useGainPluses';

export type TGainPlusesProps = Pick<EntityLike, 'hp' | 'max_hp' | 'mp' | 'max_mp'>;

/** Over HP and MP: two or three plus signs fade up when either refills, as in Genshin Impact */
export const GainPluses = ({ hp, max_hp: maxHp, mp, max_mp: maxMp }: TGainPlusesProps) => {
  const gain = useGainPluses(useBarSlide(hp, maxHp), useBarSlide(mp, maxMp));
  return (
    <div className="cow-gain-pluses" aria-hidden="true">
      {gain?.pluses.map(({ left, delay, size, color }, index) => (
        <span
          // a new element starts the animation over
          key={`${gain.startedAt}-${index}`}
          style={{ left: `${left}%`, color, '--size': `${size}px`, animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
};
