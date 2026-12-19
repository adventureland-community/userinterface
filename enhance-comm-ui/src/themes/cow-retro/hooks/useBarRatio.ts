import { getReact } from '../../../host/react';

/** How full a bar is, and whether its last change was a gain, which holds until the next one */
export const useBarRatio = (value = 0, max = 0) => {
  const React = getReact();
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const last = React.useRef({ ratio, isRising: false });
  if (ratio !== last.current.ratio) {
    last.current = { ratio, isRising: ratio > last.current.ratio };
  }
  return last.current as { ratio: number; isRising: boolean };
};
