import { resolveCharacterLook } from '../../../host/icons';
import { resolveClassColor } from '../../../lib/colors';
import { characterPortraitHtml } from './portraitHtml';

/** Head and shoulders on the class colour, framed as on every plate, for places drawn from HTML strings */
export const faceHtml = (id: string, size: number, who: { ctype?: string; name?: string }) => {
  const look = resolveCharacterLook(id, who);
  const portrait = look ? characterPortraitHtml(look, size) : '';
  const color = resolveClassColor(look?.ctype ?? who.ctype);
  return `<span class="cow-face" style="width:${size}px;height:${size}px;--class-color:${color}"><span class="cow-portrait" style="width:${size}px;height:${size}px">${portrait}</span></span>`;
};
