import { characterIconHtml } from "../lib/gameIcon";
import { activeTheme } from "../themes";

/** A character's face in a meter or its tooltip: the theme's when it has one, else ECU's icon */
export function meterFaceHtml(
  id: string,
  size: number,
  who: { ctype?: string; name?: string },
): string {
  const themed = activeTheme().faceHtml;
  if (themed) return themed(id, size, who);
  return characterIconHtml(id, { size, ctype: who.ctype, name: who.name });
}
