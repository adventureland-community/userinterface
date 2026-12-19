import { getReact } from '../../../host/react';
import type { TBarSlide } from '../helpers/barSlide';
import { nextGainPluses, type TGainPluses } from '../helpers/gainPluses';

/** The plus signs of the last gain on any of these bars */
export const useGainPluses = (...slides: TBarSlide[]): TGainPluses | null => {
  const last = getReact().useRef(null) as { current: TGainPluses | null };
  last.current = slides.reduce(nextGainPluses, last.current);
  return last.current;
};
