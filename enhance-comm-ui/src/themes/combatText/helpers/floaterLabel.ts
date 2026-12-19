import { getG } from '../../../host/al';
import type { FloaterMeta } from '../../../host/combatText';
import { conditionSkin, skillSkin } from '../../../lib/gameIcon';
import { CONDITION_SKILL, LIFESTEAL_EMOJI } from '../const';

import { COINS, hasSkin } from './skinIcon';

export const isCallout = (message: string) => !/\d/.test(message);

/** A debuff's own icon, which for Cursed or Marked is its skill's */
export const debuffSkin = (debuff: string) => {
  const skill = CONDITION_SKILL[debuff];
  const skin = skill ? skillSkin(skill) : conditionSkin(debuff);
  return hasSkin(skin) ? skin : undefined;
};

/** What restored it: the potion that gives as much, or else the regen skill */
const potionSkin = ({ kind, amount }: NonNullable<FloaterMeta['potion']>) => {
  const potion = Object.values<any>((getG() as any)?.items ?? {}).find(
    (item) =>
      item?.type === 'pot' &&
      item.gives?.some(([stat, given]: [string, number]) => stat === kind && given === amount),
  );
  return potion?.skin ?? skillSkin(`regen_${kind}`);
};

const skinOf = (meta: FloaterMeta) => {
  if (meta.status) return debuffSkin(meta.status);
  if (meta.color === 'gold' || meta.color === '+gold') return COINS;
  if (meta.icon === LIFESTEAL_EMOJI) return conditionSkin('mlifesteal');
  if (meta.potion) return potionSkin(meta.potion);
  // a ranger's healing arrow is a plain attack, its bow says more
  const isNamedSkill = meta.skill && meta.skill !== 'attack';
  return isNamedSkill && (meta.icon || meta.blastCount || meta.tag)
    ? skillSkin(meta.skill!)
    : undefined;
};

/** The game icons shown before a text, in place of the module's emoji */
export const skinsOf = (meta: FloaterMeta): string[] => {
  if (meta.skins) return meta.skins;
  const skin = skinOf(meta);
  return hasSkin(skin) ? [skin] : [];
};

/** The debuff row under the feet: emoji that stay text, and the icons of the rest */
export const debuffRowOf = (
  debuffs: string[],
  emoji: string[],
): Pick<FloaterMeta, 'raw' | 'skins'> => ({
  raw: emoji.filter((_, index) => !debuffSkin(debuffs[index])).join(''),
  skins: debuffs.flatMap((debuff) => debuffSkin(debuff) ?? []),
});

/** "×7" targets, repeats counted, no "(+237)" last-hit suffix, thousands grouped */
export const formatLabel = (meta: Partial<FloaterMeta>, hasIcon: boolean) => {
  let label = meta.raw ?? '';
  if (hasIcon && meta.icon) label = label.replace(meta.icon, '');
  // "👁️ CURSED"
  if (hasIcon && meta.status) label = label.slice(label.indexOf(' ') + 1);
  return label
    // no space after an emoji, which has its own
    .replace(/(\d+)\u{1F47E} (\S+)/u, `×$1${meta.critPack ? ' crit' : ''} $2`)
    .replace(/ \(\+\d+\)$/, '')
    .replace(/\d{4,}/g, (digits) => Number(digits).toLocaleString('en-US'))
    .concat(meta.repeats ? ` ×${meta.repeats + 1}` : '');
};
