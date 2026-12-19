import type { TCombatTextTheme } from '../../types';

import { MAX_CALLOUT_SCALE, MAX_SCALE, MIN_SCALE, REPEAT_MS } from './const';
import { dressFloater, dressOf } from './helpers/dressFloater';
import { debuffSkin, formatLabel, isCallout, skinsOf } from './helpers/floaterLabel';
import { isHitWord } from './helpers/hitWords';
import { createTextLayout, keepClear, type TLabel } from './helpers/textLayout';
import { themePrefs, themeStyle } from './helpers/themeStyle';

const layout = createTextLayout();

const clampScale: TCombatTextTheme['clampScale'] = (scale, message) =>
  Math.max(MIN_SCALE, Math.min(isCallout(message) ? MAX_CALLOUT_SCALE : MAX_SCALE, scale));

const debuffRowOf: TCombatTextTheme['debuffRowOf'] = (debuffs, emoji) => ({
  raw: emoji.filter((_, index) => !debuffSkin(debuffs[index])).join(''),
  skins: debuffs.flatMap((debuff) => debuffSkin(debuff) ?? []),
});

/** Where mobs stack, the biggest burn shows */
const clearFootLabels: TCombatTextTheme['clearFootLabels'] = (labels) => {
  const boxes = labels.map(({ text, x, y, burn }) => {
    const scale = text.scale?.x ?? 1;
    const { width = 0, height = 0 } = text.getLocalBounds?.() ?? {};
    return { text, burn, x, y: y + text.y + height * scale, w: width * scale, h: height * scale };
  });
  const kept = keepClear(boxes.sort((a, b) => b.burn - a.burn));
  boxes.forEach((box) => (box.text.visible = kept.includes(box)));
  return kept;
};

const placeFloaters: TCombatTextTheme['placeFloaters'] = (floaters, obstacles, now) => {
  const labels: TLabel[] = [];
  for (const text of floaters) {
    const meta = text.__ecuCombat;
    const dress = dressOf(text);
    if (!meta || !dress || text.alpha <= 0) continue;
    const scale = meta.baseScale * meta.qualityScale;
    const column = isCallout(meta.raw ?? '');
    labels.push({
      key: text,
      x: meta.followX,
      y: meta.followY,
      w: dress.width * scale,
      h: dress.height * scale,
      column,
      important: column || !!meta.mine || meta.blastCount != null || meta.color === 'heal',
    });
  }

  const placed = layout(labels, obstacles, now);
  for (const text of floaters) {
    const at = placed.get(text);
    text.visible = !!at;
    if (!at) continue;
    text.x = at.x + dressOf(text)!.shift * (text.scale?.x ?? 1);
    text.y = at.y;
  }
};

/** Combat text as on caracAL's live map: one dark outline, game icons, a free spot for each */
export const combatText: TCombatTextTheme = {
  themePrefs,
  themeStyle,
  clampScale,
  labelOf: (meta) => formatLabel(meta, skinsOf(meta).length > 0),
  dressFloater,
  debuffRowOf,
  isHitWord,
  repeatMs: REPEAT_MS,
  clearFootLabels,
  placeFloaters,
};
