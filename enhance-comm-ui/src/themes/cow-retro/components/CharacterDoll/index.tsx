import type { EntityLike } from '../../../../host/globals';
import { e, getReact } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import { characterDollHtml } from '../../helpers/portraitHtml';
import { weaponHtml, weaponPoses } from '../../helpers/weaponHtml';
import { useWeaponGlow } from '../../hooks/useWeaponGlow';

export type TCharacterDollProps = { entity: EntityLike };

const SCALE = 4;

/** The whole character in its cosmetics, weapons in hand, on a stage in its class's colour */
export const CharacterDoll = ({ entity }: TCharacterDollProps) => {
  const React = getReact();
  const { skin, cx, rip, slots, ctype } = entity;
  const { mainhand, offhand } = slots ?? {};
  const mainhandGlow = useWeaponGlow(mainhand);
  const offhandGlow = useWeaponGlow(offhand);
  const poses = weaponPoses(mainhand, offhand);
  const { isSideways, isFlying } = poses.mainhand;
  // the tick re-renders ten times a second, looks hardly ever change
  const html = React.useMemo(() => {
    const body = characterDollHtml({ skin, cx, rip }, SCALE, isSideways);
    const isArmed = body && !rip;
    const weapons = isArmed
      ? weaponHtml(mainhand, {
          pose: poses.mainhand,
          isMainhand: true,
          scale: SCALE,
          glow: mainhandGlow,
        }) +
        weaponHtml(offhand, {
          pose: poses.offhand,
          isMainhand: false,
          scale: SCALE,
          glow: offhandGlow,
        })
      : '';
    return weapons + body;
  }, [skin, JSON.stringify(cx), rip, JSON.stringify([mainhand, offhand]), mainhandGlow, offhandGlow]);
  if (!html) return null;
  return (
    <div
      className="cow-doll"
      aria-hidden="true"
      style={{ '--doll-color': resolveClassColor(ctype, '#888888') }}
    >
      <div
        className={`cow-doll__figure ${isFlying && !rip ? 'is-flying' : ''}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
