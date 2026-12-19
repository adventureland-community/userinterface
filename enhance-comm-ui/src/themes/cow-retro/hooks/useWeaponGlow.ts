import type { SlotLike } from '../../../host/globals';
import { getReact } from '../../../host/react';
import { weaponGlowUrl } from '../helpers/weaponHtml';

/** Image address of a weapon's glow; empty without one, or until it is drawn */
export const useWeaponGlow = (item: SlotLike | null | undefined): string => {
  const React = getReact();
  const [url, setUrl] = React.useState('');
  React.useEffect(() => {
    let isCurrent = true;
    setUrl('');
    weaponGlowUrl(item)
      ?.then((drawn) => isCurrent && setUrl(drawn))
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [item?.name, item?.level]);
  return url;
};
