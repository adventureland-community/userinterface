import { getG } from '../../../../host/al';
import { e, getReact } from '../../../../host/react';
import { skinSheetHtml } from '../../../../lib/gameIcon';
import { resolveMaxXp } from '../../../../lib/maxXp';
import type { TPlayerFrameProps } from '../../../types';
import { CLASS_ICON_PATH } from '../../const/classIcons';
import { Portrait } from '../Portrait';

const WEAPON_SIZE = 26;
const FACE_SIZE = 44;

/**
 * The watched character as one capsule, after the Zenless Zone Zero profile pill the user gave:
 * class badge with a red tag (mobs on it), name, level and XP, weapon, and the face in the round end.
 * The strip has its bars; a click opens its paperdoll.
 */
export const PlayerCapsule = ({ entity, aggroCount, onOpen }: TPlayerFrameProps) => {
  const React = getReact();
  const maxXp = resolveMaxXp(entity);
  const xpRatio = maxXp && entity.xp != null ? Math.min(1, Math.max(0, entity.xp / maxXp)) : 0;
  const weapon = entity.slots?.mainhand?.name;
  // the tick re-renders ten times a second, the weapon hardly ever changes
  const weaponHtml = React.useMemo(() => {
    const skin = weapon && (getG() as any)?.items?.[weapon]?.skin;
    if (!weapon) return null;
    return skinSheetHtml(skin || weapon, WEAPON_SIZE, weapon, {
      fallbackSkins: [weapon],
      placeholder: true,
    });
  }, [weapon]);
  const iconPath = CLASS_ICON_PATH[entity.ctype ?? ''];

  return (
    <button type="button" className="cow-player-capsule" title="Open paperdoll" onClick={onOpen}>
      <span className="cow-player-capsule__badge">
        {iconPath && (
          <svg viewBox="0 0 256 256" aria-hidden="true">
            <path d={iconPath} />
          </svg>
        )}
        {aggroCount > 0 && <span className="cow-player-capsule__aggro">{aggroCount}</span>}
      </span>
      <span className="cow-player-capsule__text">
        <span className="cow-player-capsule__name">{entity.name ?? entity.id}</span>
        <span className="cow-player-capsule__sub">
          Lv {entity.level ?? '?'}
          {!!maxXp && ` · ${(xpRatio * 100).toFixed(1)}%`}
        </span>
      </span>
      {weaponHtml && (
        <span className="cow-player-capsule__weapon" dangerouslySetInnerHTML={{ __html: weaponHtml }} />
      )}
      <span className="cow-player-capsule__face">
        <Portrait look={entity} size={FACE_SIZE} />
      </span>
    </button>
  );
};
