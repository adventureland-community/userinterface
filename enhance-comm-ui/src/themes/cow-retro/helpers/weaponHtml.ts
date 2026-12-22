import { getG } from '../../../host/al';
import type { SlotLike } from '../../../host/globals';
import { skinSheetHtml } from '../../../lib/gameIcon';
import { GLOW_PADDING, glowUrl, ICON_SIZE, MAP_SCALE, weaponGlow } from './weaponGlow';
import { weaponPose, type TWeaponPose } from './weaponPose';

const OUTLINE_FILTER = ['2px 0', '-2px 0', '0 2px', '0 -2px']
  .map((offset) => `drop-shadow(${offset} 0 #444)`)
  .join(' ');

type TItem = SlotLike | null | undefined;

const defOf = (item: TItem) => item?.name && (getG() as any)?.items?.[item.name];
// a burning weapon's `skin` is in flames, and `skin_r` how it rests on the map
const skinOf = (def: any) => def.skin_c || def.skin;

/** Glow of an upgraded weapon, as the client draws it; none below its level */
export const weaponGlowUrl = (item: TItem) => {
  const def = defOf(item);
  if (!def) return undefined;
  const grade = Math.min(4, Number((window as any).calculate_item_grade?.(def)) || 0);
  const glow = weaponGlow(item!.level ?? 0, grade);
  const { scale = 1, accent = '#DBDBBF' } = def.cx ?? {};
  return glow && glowUrl(skinOf(def), scale, glow, accent);
};

/** How a character holds what is in its hands */
export const weaponPoses = (mainhand: TItem, offhand: TItem) => {
  const isDual = defOf(offhand)?.type === 'weapon';
  const poseOf = (item: TItem, isMainhand: boolean) => {
    const def = defOf(item);
    const isBurning = !!def?.skin_r;
    return weaponPose({ name: item?.name, wtype: def?.wtype, isBurning, isMainhand, isDual });
  };
  return { mainhand: poseOf(mainhand, true), offhand: poseOf(offhand, false) };
};

export type TWeaponOptions = {
  pose: TWeaponPose;
  isMainhand: boolean;
  /** screen pixels of a sprite pixel */
  scale: number;
  glow?: string;
};

/**
 * A weapon in the hand of a character facing the viewer, as large as on the map, but mostly in
 * front of the body, which hides it there. Empty for what is worn but not shown, like a shield.
 */
export const weaponHtml = (item: TItem, { pose, isMainhand, scale, glow }: TWeaponOptions) => {
  const def = defOf(item);
  if (!def || !(def.type === 'weapon' || (isMainhand && def.type === 'tool'))) return '';
  const iconSize = ICON_SIZE * scale;
  const icon = skinSheetHtml(skinOf(def), iconSize, undefined, { nativeTitle: false });
  if (!icon) return '';

  const itemScale = def.cx?.scale ?? 1;
  // the glow is measured on the map, so a weapon drawn smaller there has more of it around
  const margin = (GLOW_PADDING / MAP_SCALE / itemScale) * scale;
  const glowSize = iconSize + 2 * margin;
  const glowHtml = `<img class="cow-doll__glow" alt="" src="${glow}" style="left: ${-margin}px; top: ${-margin}px; width: ${glowSize}px; height: ${glowSize}px">`;

  const { x, y, turn, turnTo, isMirrored, isBehind } = pose;
  const side = isMainhand ? 1 : -1;
  const style = [
    `left: calc(50% + ${side * x * scale - iconSize / 2}px)`,
    `bottom: ${y * scale}px`,
    'transform-origin: 50% 100%',
    `transform: scaleX(${side}) rotate(${turn}deg) scale(${isMirrored ? -itemScale : itemScale}, ${itemScale})`,
  ].join('; ');
  const swing = turnTo == null ? '' : `--swing: ${side * (turnTo - turn)}deg; `;
  const className = `cow-doll__weapon ${swing && 'is-swinging'}`;
  const place = `class="${className}" style="${swing}${style}; width: ${iconSize}px; height: ${iconSize}px`;
  const look = `z-index: ${isBehind ? 0 : 1}; filter: ${glow ? 'none' : OUTLINE_FILTER}`;
  // the glow on its own, behind the body even when the weapon is in front: over it, it hides the face
  return (glow ? `<div ${place}">${glowHtml}</div>` : '') + `<div ${place}; ${look}">${icon}</div>`;
};
