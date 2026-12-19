import type { FloaterMeta, FloaterText } from '../host/combatText';
import type { FloaterSize } from '../host/floaterSeats';
import type { EntityLike } from '../host/globals';
import type { TextNodeLike } from '../host/nameplateStyle';
import type { CombatTextPrefs } from '../lib/combatTextSettings';
import type { CombatTextStylePatch } from '../lib/floatTextStyle';
import type { VitalsColumnProps } from '../ui/chrome/VitalsColumn';
import type { TThemeId } from './const/theme';

/**
 * What a theme may replace. Every part is optional, and what it leaves out keeps the ECU look.
 * To add a theme: a folder here, its id in `const/theme.ts`, its object in `index.ts`.
 */
export type TTheme = {
  id: TThemeId;
  label: string;
  help: string;
  /** scope every rule to `html[data-ecu-theme='<id>']`, or to classes only this theme renders */
  styles?: string;
  /** name row and HP / MP bars of unit frames, roster, enemies, bosses and threat */
  UnitVitals?: (props: VitalsColumnProps) => any;
  /** name at the top of the paperdoll */
  PaperdollTitle?: (props: { entity: EntityLike; name: string }) => any;
  /** the character itself, beside its gear in the paperdoll */
  PaperdollFigure?: (props: { entity: EntityLike }) => any;
  /** inside of a character's button in the bottom strip */
  CharacterHud?: (props: TCharacterHudProps) => any;
  /** image address of a skin's icon without its black backdrop; rejects when there is none */
  cutIconUrl?: (skin: string) => Promise<string>;
  combatText?: TCombatTextTheme;
  nameplate?: TNameplateTheme;
};

/** Names over the heads on the map */
export type TNameplateTheme = {
  /** stock measures the name in this font */
  fontFamily: () => string;
  /** restyles a fresh stock `name_tag`; called again for the same one after a zoom */
  dressNameplate: (root: TextNodeLike, owner: { ctype?: string; isOwn: boolean }) => void;
};

export type TRosterCharacter = {
  name: string;
  level?: number;
  ctype?: string;
  skin?: string;
  cx?: any;
  rip?: boolean;
  /** the server it is on, e.g. US III */
  server: string;
  isOnOtherServer: boolean;
};

export type TCharacterHudProps = {
  character: TRosterCharacter;
  /** missing while the character is out of sight: the roster carries no HP */
  entity?: EntityLike;
  isFocused: boolean;
  /** ends of the strip, where the watched character leads */
  isFirst: boolean;
  isLast: boolean;
};

export type TCombatTextTheme = {
  /** the user's prefs, with the theme's own defaults where they were left alone */
  themePrefs: (prefs: CombatTextPrefs) => CombatTextPrefs;
  themeStyle: (style: CombatTextStylePatch, quality: number) => CombatTextStylePatch;
  clampScale: (scale: number, message: string) => number;
  /** the text to show for `meta.raw` */
  labelOf: (meta: FloaterMeta) => string;
  /** adds icons and rims, after the text is made and after each change to it */
  dressFloater: (text: FloaterText, meta: FloaterMeta) => void;
  /** a dressed text's size with its icons, without its skill tag */
  sizeOf: (text: FloaterText) => FloaterSize | undefined;
  /** the debuff row under the feet: emoji that stay text, and the icons of the rest */
  debuffRowOf: (debuffs: string[], emoji: string[]) => Pick<FloaterMeta, 'raw' | 'skins'>;
  /** a callout repeated on its entity within this time counts up the first one */
  repeatMs: number;
};
