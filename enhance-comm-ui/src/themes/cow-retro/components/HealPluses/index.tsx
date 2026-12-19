import { e } from '../../../../host/react';
import { useHealPluses } from '../../hooks/useHealPluses';

/** Over HP and MP: two or three plus signs fade up for each heal, as in Genshin Impact */
export const HealPluses = ({ id }: { id: string }) => {
  const heal = useHealPluses(id);
  return (
    <div className="cow-heal-pluses" aria-hidden="true">
      {heal?.pluses.map(({ left, delay, size, color }, index) => (
        <span
          // a new element starts the animation over
          key={`${heal.startedAt}-${index}`}
          style={{ left: `${left}%`, color, '--size': `${size}px`, animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
};
