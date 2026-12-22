import type { EntityLike } from '../host/globals';
import type { TextNodeLike } from '../host/nameplateStyle';
import type { CombatTextPrefs } from '../lib/combatTextSettings';
import type { VitalsColumnProps } from '../ui/chrome/VitalsColumn';
import type { TThemeId } from './const/theme';

/** Semantic CSS custom properties a theme can set without writing raw overrides. */
export type TThemeToken =
  | 'bg'
  | 'panel'
  | 'surface'
  | 'border'
  | 'text'
  | 'muted'
  | 'accent'
  | 'radius'
  | 'radiusSm'
  | 'shadow';

/** Explicit layout capabilities so core HUD frames never guess from `UnitVitals`. */
export type TThemeLayout = {
  /** Roster player chip width (px) when portraits are off. */
  rosterChipWidth?: number;
  /** Roster player chip width (px) when portraits are on. */
  rosterChipWidthWithPortrait?: number;
  /** Max columns for the desktop Players roster grid. */
  rosterMaxCols?: number;
  /** Width + gap of one effect icon in the roster/unit frames (px). */
  effectIconPitch?: number;
  /** True when the theme's UnitVitals renders the entity's level itself. */
  ownsLevelBadge?: boolean;
  /** True when the theme's UnitVitals renders CC/control badges instead of the name row. */
  ownsControlBadges?: boolean;
  /** True when the theme's UnitVitals paints its own frame tint border. */
  ownsFrameTint?: boolean;
  /** True when the boss bar has room for an MP bar. */
  bossShowMp?: boolean;
  /** True when the boss bar renders target + effects below the bars instead of inline. */
  bossMetaBelow?: boolean;
  /** Extra padding around the scrollable boss stack (e.g. for thick outlines). */
  bossStackPadding?: string;
  /** True when Enemies rows name each mob's target (so groups split by target). */
  enemiesGroupByTarget?: boolean;
  /** True when effect icons animate a smooth `--fx-left` radial countdown ring. */
  effectRing?: boolean;
};

/**
 * What a theme may replace. Every part is optional, and what it leaves out keeps the ECU look.
 * To add a theme: a folder here, its id in `const/theme.ts`, its object in `index.ts`.
 */
export type TTheme = {
  id: TThemeId;
  label: string;
  help: string;
  /** Semantic CSS variables emitted on `html[data-ecu-theme='<id>']` as `--ecu-theme-<key>`. */
  tokens?: Partial<Record<TThemeToken, string>>;
  /** Explicit layout capabilities read by core HUD components. */
  layout?: TThemeLayout;
  /** scope every rule to `html[data-ecu-theme='<id>']`, or to classes only this theme renders */
  styles?: string;
  /** name row and HP / MP bars of unit frames, roster, enemies, bosses and threat */
  UnitVitals?: (props: VitalsColumnProps) => any;
  /** name at the top of the paperdoll */
  PaperdollTitle?: (props: { entity: EntityLike; name: string }) => any;
  /** HP, MP and XP of the paperdoll */
  PaperdollBars?: (props: { entity: EntityLike; maxXp?: number }) => any;
  /** the character itself, beside its gear in the paperdoll */
  PaperdollFigure?: (props: { entity: EntityLike }) => any;
  /** heading of the paperdoll's comparison with the watched character */
  PaperdollVersus?: (props: { entity: EntityLike; watching: EntityLike }) => any;
  /** the watched character's frame, in place of ECU's bars (not on a phone) */
  PlayerFrame?: (props: TPlayerFrameProps) => any;
  /** inside of a character's button in the bottom strip */
  CharacterHud?: (props: TCharacterHudProps) => any;
  /** how long an ended buff or debuff stays, as `.is-leaving`, for its exit animation */
  effectExitMs?: number;
  /** SVG for the bottom-right buttons, by kind (`center`, `bag`, ...); the rest keep ECU's */
  actionIcons?: Record<string, string>;
  /** a character's face for meters and their tooltips, by id; ECU's icon when absent */
  faceHtml?: (id: string, size: number, who: { ctype?: string; name?: string }) => string;
  /** The target frame steps aside while the boss bar shows the same unit */
  hideBossTarget?: boolean;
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

/** How combat text differs from ECU's; outlines, rims and game icons are the same in every theme */
export type TCombatTextTheme = {
  /** the user's prefs, with the theme's own defaults where they were left alone */
  themePrefs: (prefs: CombatTextPrefs) => CombatTextPrefs;
  fontFamily: () => string;
  clampScale: (scale: number, message: string) => number;
};

export type TPlayerFrameProps = {
  entity: EntityLike;
  /** mobs that have the character as their target */
  aggroCount: number;
  onOpen: () => void;
};
