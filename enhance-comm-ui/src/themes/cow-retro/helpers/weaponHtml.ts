import { getG } from '../../../host/al';
import type { SlotLike } from '../../../host/globals';
import { skinSheetHtml } from '../../../lib/gameIcon';

const ICON_SIZE = 20;
// the client's map runs at 2x, and its glow is measured in those pixels
const MAP_SCALE = 2;

/** The client's `item_upgrade_glow`: from +10 on, rare bases a little earlier, stronger to +13 */
export const weaponGlow = (level: number, grade: number) => {
  if (level + grade < 10) return undefined;
  return 8 + (Math.min(level, 13) + [1, 1.5, 2, 2, 2][grade] - 10) * 3;
};

const glowFilter = (distance: number, color: string, scale: number) => {
  const reach = (distance * scale) / MAP_SCALE;
  return `drop-shadow(0 0 ${reach * 0.12}px ${color}) drop-shadow(0 0 ${reach * 0.35}px ${color})`;
};

const OUTLINE_FILTER = ['2px 0', '-2px 0', '0 2px', '0 -2px']
  .map((offset) => `drop-shadow(${offset} 0 #444)`)
  .join(' ');

/**
 * A weapon where the client holds it on a character facing the viewer (`cosmetics_logic`, j = 0),
 * which is behind the body. Empty for what is worn but not shown, like a shield.
 */
export const weaponHtml = (item: SlotLike | null | undefined, isMainhand: boolean, scale: number) => {
  const def = item?.name && (getG() as any)?.items?.[item.name];
  if (!def || !(def.type === 'weapon' || (isMainhand && def.type === 'tool'))) return '';
  const icon = skinSheetHtml(def.skin_r || def.skin_c || def.skin, ICON_SIZE * scale, undefined, {
    nativeTitle: false,
  });
  if (!icon) return '';

  const { extension, small, scale: itemScale = 1, accent = '#DBDBBF' } = def.cx ?? {};
  const side = isMainhand ? 1 : -1;
  const x = extension ? side * (small ? -8 : -3) : 0;
  let y = extension ? -5 : -6;
  if (small) y -= 5;
  if (itemScale <= 0.5) y -= 6;
  else if (itemScale <= 0.75) y -= 3;

  const grade = Math.min(4, Number((window as any).calculate_item_grade?.(def)) || 0);
  const glow = weaponGlow(item.level ?? 0, grade);
  const style = [
    `left: calc(50% + ${x * scale}px)`,
    `bottom: ${-y * scale}px`,
    `transform: translateX(-50%) rotate(${extension ? side * 90 : 0}deg) scale(${side * itemScale}, ${itemScale})`,
    `filter: ${glow ? glowFilter(glow, accent, scale) : OUTLINE_FILTER}`,
  ].join('; ');
  return `<div class="cow-doll__weapon" style="${style}">${icon}</div>`;
};
