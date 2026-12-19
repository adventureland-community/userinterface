import type { TBarSlide } from './barSlide';

/** One plus sign; `left` in percent of the bars */
export type TPlus = { left: number; delay: number; size: number; color: string };
export type TGainPluses = { startedAt: number; pluses: TPlus[] };

const MIN_COUNT = 2;
const MAX_COUNT = 3;
const MAX_DELAY_MS = 350;
/** Another gain this soon leaves the pluses on their way, or they would never get up */
const MIN_GAP_MS = 800;
// bright greens and pinks, the colours of heals in combat text
const COLORS = ['#3dff7a', '#7dffa8', '#b8ffd0', '#ff6fc2', '#ff9ad5', '#ffc2e6'];

const between = (from: number, to: number) => from + Math.random() * (to - from);
const anyOf = <TItem>(items: TItem[]) => items[Math.floor(Math.random() * items.length)];

/** Pluses for a bar that just gained, spread over its fill; else the last ones, to finish */
export const nextGainPluses = (
  last: TGainPluses | null,
  { from, ratio, startedAt }: TBarSlide,
): TGainPluses | null => {
  if (from >= ratio || (last && startedAt - last.startedAt < MIN_GAP_MS)) return last;
  const count = Math.round(between(MIN_COUNT, MAX_COUNT));
  const pluses = Array.from({ length: count }, (_, index) => ({
    // one in each part of the fill, or they bunch up
    left: ((index + between(0.2, 0.8)) / count) * ratio * 100,
    delay: between(0, MAX_DELAY_MS),
    size: between(10, 14),
    color: anyOf(COLORS),
  }));
  return { startedAt, pluses };
};
