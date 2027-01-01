import { getReact } from '../../../host/react';
import { onDamage } from '../../../sockets/hub';
import { isHealHit, nextHealPluses, type THealPluses } from '../helpers/healPluses';

/** The plus signs of the last heal a character got */
export const useHealPluses = (id: string): THealPluses | null => {
  const React = getReact();
  const [last, setLast] = React.useState(null as THealPluses | null);
  React.useEffect(
    () =>
      onDamage((hit) => {
        if (hit.target !== id || !isHealHit(hit)) return;
        setLast((shown: THealPluses | null) => nextHealPluses(shown, hit.at));
      }),
    [id],
  );
  return last;
};
