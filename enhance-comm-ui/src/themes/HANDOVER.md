# Themes: handover

ECU can change its look under **Settings → Comm UI → Theme**. `ecu` is the original look and the default. `cow-retro` is the first theme, ported from caracAL's live map (`web/` in the caracAL repo).

State on 2026-12-20, branch `feat/theme/retro-expansion`, version 0.22.0.

| Branch | PR | State |
|---|---|---|
| `feature/ecu/combat-text-damage-status` (0.21.2) | #3 into `feature/enhance-comm-ui` | Pushed. It takes in the base up to the maintainer's 0.21.1, so #3 no longer conflicts |
| `feat/theme/retro-expansion` (0.22.0) | #4, same base | Pushed: #3 plus the theme |

#3 goes in first; then #4 shows only the theme. A change to #3 is made there and merged in here. Both push to the remote `fork` without force.

The third round: skill numbers kept apart from a crowd's, volley totals, "Number motion" and "Skill names" settings, MAGIPORT!, kills per minute in a hidden tab, open menus on top, the new paperdoll, sharper map names with a whole outline. All of it is built into `../enhance-comm-ui.js`.

The user plays with it on https://adventure.land/hub and reports by screenshot. They confirmed that fights are smooth again and that the aggro number sits right.

## First thing to do

1. Ask the user how the third round looks. None of it was seen in the game, above all: the paperdoll (where the weapon sits, how strong it glows), map names at several zooms, and skills in a crowded fight.
2. Ask about the round minimap and the widgets under "Open" too.

To run it, paste the built `enhance-comm-ui.js` from the repo root into Tampermonkey, or install `http://127.0.0.1:3927/dev.user.js` and run `npm run dev`. Keep only one ECU script enabled.

## How a theme plugs in

ECU's components ask `activeTheme()` for a part, and draw their own look when the theme has none. The parts are listed in `types.ts` (`TTheme`).

| Part | What it replaces | Asked for in |
|---|---|---|
| `styles` | CSS, for everything that has a class | `src/host/theme.ts` |
| `UnitVitals` | Name row and HP / MP bars: unit frames, roster, enemies, bosses, threat | `ui/chrome/VitalsColumn.ts` |
| `CharacterHud` | Inside of a character's button in the bottom strip | `host/commChrome/characterChips.ts` |
| `PaperdollTitle`, `PaperdollBars`, `PaperdollFigure` | Name at the top of the paperdoll, its HP, MP and XP, and the character beside its gear | `ui/frames/EntityInfo.ts` |
| `combatText` | Font, default settings and size limits of floating numbers; their look is shared | `host/combatText.ts` |
| `nameplate` | Names over the heads on the map | `host/nameplateSharpness.ts` |

`src/host/theme.ts` puts the theme on the page: the `data-ecu-theme` attribute, the CSS, the font variables. It also redraws the strip and the map names when the setting changes.

**To add a theme:**

1. Add its id to `const/theme.ts`.
2. Make a folder that exports a `TTheme`. Every part is optional.
3. Register it in `index.ts`. The settings button appears by itself.

Scope CSS to `html[data-ecu-theme='<id>']`, or to classes only that theme renders.

## Where things are (`cow-retro/`)

| What | Where |
|---|---|
| Colours, strip layout, restyled stock panels | `styles.ts` |
| Bar with the sliding loss or gain, and the face beside it (shared by strip and unit frames) | `components/PlateBar`, `PlateFace` |
| Dialogs, mail, market, bank, command, chat, paperdoll, menus, window title bars: lists of classes by role | `panelStyles.ts` |
| Meters, buffs and debuffs, aggro count, timeline, farm, minimap, info chips, bag, item badges | `hudStyles.ts` |
| Chart colours and font, which a canvas cannot take from CSS | `src/ui/meter/chartSkin.ts` |
| Font picker in the settings | `src/ui/frames/settings/ThemeFontRow.ts`, `../helpers/installedFonts.ts` |
| Portrait, name row, unit frames | `components/Portrait`, `NameRow`, `UnitVitals` |
| Squad strip | `components/CharacterHud` |
| Combat text in every theme: wording, icons, white rim | `../combatText/helpers/floaterLabel.ts`, `skinIcon.ts`, `dressFloater.ts`; outline and fills in `src/lib/floatTextStyle.ts` |
| Combat text, for every theme: free spots ("Own spot"), skill names | `src/host/floaterSeats.ts`, `src/lib/floatTextLayout.ts`, `src/host/hitWords.ts` |
| Character in the paperdoll, weapon and its glow | `components/CharacterDoll`, `helpers/weaponHtml.ts` |
| Map names | `nameplate/index.ts` |
| When a font gets bold (shared by all themes) | `../helpers/themeFontWeight.ts` |

## Decisions the user made

- **Code style:** caracAL's `web/` conventions. JSX component folders, `helpers/`, `const/`, `T`-prefixed types, arrow functions, full names, prettier with single quotes and width 100 (`.prettierrc.json` here). Not ECU's nested `e()` calls.
- **Font:** a setting, never bundled, since a font may not be free. Empty means Arial Black, the closest to Inpin Hongmengti among fonts that come with Windows and macOS; the game's font steps in elsewhere, and can be picked as `pixel`. Chromium on a computer lists the installed fonts (it asks for permission once), other browsers get a text field. Light fonts are drawn bold; a font that is heavy by design, like Inpin Hongmengti, is left alone.
- **Strip:** follows a Zenless Zone Zero screenshot. One slanted black plate, the watched character first (A B C D, watching C, becomes C D A B), MP set into the lower right of HP, HP digits in a foot. Faces look sideways, centered, with the head over the plate's top edge. The name is over the plate; level and server are under it, for the watched one in the gap beside its foot.
- **One bar everywhere:** party, player, target, enemies, bosses and threat use the strip's slanted plate, with HP green to yellow and MP violet. A size is a handful of CSS variables in `components/UnitVitals/styles.ts`.
- **MP set into HP:** player, target and boss bars lay MP over HP's lower right corner with a black ring (`box-shadow`), as the strip does; party chips are too low for it and keep two bars. Boss bars show MP here, and not in ECU.
- **Boss bars:** level, name, TTK and HP% over the plate; under it its effects, and on the right its target (crosshair, arrow, name in its class's colour), which drops to a line of its own when they fill the first.
- **Monster portraits:** humanoids show their face like characters do (the game's `humanoid` flag, plus a list in `portraitHtml.ts` of mobs with the same 26 x 36 frame); the rest are shown whole.
- **Boss panel:** it scrolls, so `BossBarPanel` pads it, or it cuts off outlines.
- **Map names:** a slanted tag in the class's colour for own characters; outlined text for others, which runs from green over white into the class's colour while online (an underline before; plain green to class would not show on a rogue). "Online" is the stock client's own sign: a player who is not AFK.
- **Every bar slides, by the amount lost or gained:** the fill snaps, and one sliver as wide as the change shrinks over it (`helpers/barSlide.ts`). A fight moves every bar all the time, so keep it cheap: the sliver's `clip-path` moves in 12 steps. With 60 bars moving on an Intel UHD that took 2 ms a frame, a smooth `transform` 6, the former full-width twin 10. Rows need a key that outlives a hit, or the slide is lost.
- **Aggro count** sits on the left end of the HP bar. In the corner it covered the name and its status badge. Fear (the pumpkin) is an icon inside it, not a badge after the name.
- **Crowd control** shows on the portrait, not as a badge after the name: Stoned turns it to stone, Deepfreezed to ice, Stunned has stars, Deep Meditation a violet halo, Sleeping Zs (`components/PlateFace`). HP and MP beside it take on the status's colours (`STATUS_FILLS` there), mobs' bars too; XP does not. The round icon has the time, the unit's tooltip the name. A new status in `HARD_CC` needs a look there; a test checks it.
- **Time Line** (Encounter Details) follows a Zenless Zone Zero screenshot too: a duration is a dark capsule rounded at both ends with a rim in its kind's colour (cooldown violet, buff lime, debuff monster pink, gear orange), the icon at its start, square with a ring in the same colour (a round crop squeezed the art). Attack and its shared-cooldown skills get one row, other skills a second. Buffs of a minute or more get their own sub-lane. No `filter` or `box-shadow` per icon: on a live track that took a 3-player fight from 17 to 9 fps.
- **Buffs and debuffs** are art cut off its black backdrop (`cutIconUrl`), on a round tile in an orange ring that runs out (`--fx-left`, set by `EffectIcon`), with a green arrow up for a buff and a red one down for a debuff. Ring and arrow have a black outline. No time under them: the tooltip has it. A party chip shows as many as fit beside the `+N` (5 on a desktop); hovering the `+N` shows all of them, buffs then debuffs, as the same `EffectIcon` with its seconds, each with its own tooltip. Once open it stays while the mouse is on it or where the `+N` was, as that comes and goes with every effect. The ring is one animation over the whole countdown (`ui/chrome/effectRing.ts`), replaced only when the end moves; a CSS transition between clock ticks stuttered. Effects over a minute are too slow to see and are just set. Icons fade and shrink in and out; `useLeavingEffects` keeps an ended one in its row for `effectExitMs`, and ECU has none.
- **Minimap** is round, with its name on a pill above it. Info chips (server, events, map, farm) are capsules with a black ring (no drop: the user disliked it on pills); a live event's colour is the ring.
- **Pills everywhere** (2026-12-22, the user: "use all pills please for the theme", and no mix of round and square corners): buttons, tabs, segmented controls, inputs, selects, chips, badges and stat rows are pills; panels, menus and tooltips have one even radius (`--cow-corner`, `--cow-corner-sm` in `styles.ts`) with a black edge, faint halftone dots and, for windows, a hard drop. Heads are see-through with a dashed line (the hazard tag by the Close button was taken out); titles white italic underlined in the accent. The bottom-right menu is a capsule of round icon buttons with Cow Retro's own filled icons (`const/actionIcons.ts`, the theme's `actionIcons`), rebuilt when the theme changes. Headings (party, Aggro) are a plate slanted on the left and round on the right, in italic small caps; a party's reads "Name · party" (`.is-party`). Meter Bars fills start flush with the row and end round (a slant at their start looked wrong). Still slanted: the squad strip and unit-frame plates (earlier decisions; ask before changing).
- **Player frame stays the vital bars.** A capsule after a Zenless Zone Zero profile pill (`components/PlayerCapsule`) was tried on 2026-12-21 and taken out: the user found the bars better, and its buffs, moved over the strip, did not show. It is not plugged in; `PlayerFrame` in `TTheme` would plug it back.
- **Windows holding a whole panel** (mail, chat, market, bank, command; `WINDOWS` in `panelStyles.ts`) are laid out like Travel: the window (`.comm-pos-<id>`) is the round box with the edge, its body clips to the same corners, the panel inside draws no edge (the window cut it). Inner boxes (wells, cards, columns) stay square: rounded inside a painted box left gaps. Segmented groups are a pill holding pills. Italic titles get `padding-right: 0.25em`, or a clipping box cuts their last letter. A shape audit that opens the panels in the overlay and lists such gaps is easy to rebuild from computed styles (rounded painted box in a painted ancestor with another radius at a shared corner).
- **Bag buttons** Upgrade, Craft, Sort, Refresh carry `data-ecu-bag-action` (and `data-count` for Upgrade); Cow Retro draws them as round icons with the count as a badge, ECU keeps the text.
- **Chat expand on a desktop** (all themes) makes the chat window large over the game (`ecu-chat-shell-wide`); before, it only widened the sidebar, so it seemed to do nothing. Mail's expand still only acts on a phone.
- **Meter windows** are laid out like the dialogs (Travel): round panel with the black edge, see-through head and foot with dashed lines, the title italic with its accent dash; the frame takes the same radius so the grouped outline follows it.
- **Meters:** Pie is cut from the meter's own rows (it used to show damage done whatever the meter), with faces on slices with room, a tooltip per slice and no legend. Graph fills its areas, shows a tooltip with everyone at the sample under the mouse, and measures its canvas inside its padding (it overflowed by 8px). Coop and PDPS have no Graph: they keep no history. Faces in meters and their tooltips come from the theme's `faceHtml` (Cow Retro: the plate's head-and-shoulders framing, in a circle, not zoomed: a zoom cut heads off; ECU: its icon) through `meters/meterFace.ts`. A "Scoreboard" view was tried twice and removed at the user's request (2026-12-22); meters saved with it paint as Bars.
- **PDPS by party, in every theme:** the server counts pdps within a party, so players are grouped under a header per party (`__party__…`, styled as a Total), share and bars within the party, no overall Total. Asked for by the user.
- **No boss twice:** with `hideBossTarget` (Cow Retro), the target frame steps aside while the boss bar is open and shows the same unit (`renderCommPanels`). Closing the boss bar brings it back. The squad strip keeps its slant.
- **Heavy font** is for headings, buttons and short labels. Mail, market, bank and dialogs keep their own font for what is read in lines, as Arial Black is too wide for tables.
- **Enemy rows** show whom a mob is after, not its name; the portrait says what it is.
- **Names over combat text:** as on caracAL, numbers pass behind the names, and the tag has caracAL's size (8px name, 10px tall). caracAL's `web/` is in `Documents/caracAL`; `E:\caracAL` is a clone without it.
- **Skills against crowds:** the maintainer (thmsn) asked on #4 to tell real AoE skills (cleave, 5-Shot, explosion) from farming so many mobs that each number cannot pop. Skills get one total per cast and never merge with plain hits. 3-Shot, 5-Shot and Fan of Knives are part of that since 0.22.0; before, each arrow kept its own number. Crowds have the older, opt-in "Clump merge" (same tile only).
- **Callouts in a crowd:** a freeze on a whole raid filled the screen, so "Merge callouts" counts the same word within 160 map px into one label (FREEZE! ×7). On in Cow Retro, off in ECU. The watched character's stays apart, so one sees being hit oneself.
- **Skill names** (CLEAVE!, STAB!) are a setting, off by default: the icon is enough, in every theme.
- **Number motion** is a setting, not part of a theme: Fountain or Own spot. Cow Retro only changes the default.
- **Debuffs in combat text** are a setting, one button each. Untouched ones follow the client's own list (`G.conditions[..].ui`), so Penalty Cooldown, Poison, Sleeping and a few more start off. Unit frames are not affected.
- **Heals:** two or three soft plus signs, each in a random bright green or pink, fade up over a character's HP and MP, after a Genshin Impact screenshot (`components/HealPluses`). Only for heals by a priest or Cupid's Bow, and for those at full HP too, so they follow the `hit` packet and not the bar: no lifesteal, potions, regeneration or the paladin's Self Heal. One set per 800 ms. The user wanted them on the bars, not around the character on the map, and no more than three.
- **Magiport** is spelled out in every theme, instead of the client's `M`.
- **Paperdoll:** the character stands beside its gear as on caracAL, in the pose of its weapon, whatever its class (`helpers/weaponPose.ts`). The user picked every pose from numbered frames of the client's attack: ask before changing one. Its bars have the face on their plate like every unit frame (alone, the slant looked off), and the comparison starts with both faces (`VersusTitle`). Weapons keep the client's sizes: the user tried larger ones and did not want them. The glow lies behind the body, its weapon glowing. `helpers/weaponGlow.ts` is the client's own GlowFilter on a canvas, within 2 of 255 of the real one, but with room to fade out: the client cuts it off in a square, and the user did not want that. CSS shadows cannot do it: the filter multiplies the item's accent past 1, so the Poucher's brown `#9D7B1B` shines yellow. Bars are the unit frames' plate, MP set into HP, with XP along its foot (`components/PaperdollBars`). Stats follow Zenless Zone Zero's character sheet: dark rows, white names and values. The grid keeps its size when a slot is empty, in both themes.
- **Combat text fade:** `fadeShare` is the part of a text's life spent fading; 0 keeps it solid. `edited` lists the prefs set by hand, which a theme's defaults leave alone.
- **Combat text look, in every theme** (2026-12-20): one dark outline, a white rim around the watched character's numbers and their icons, game icons, grouped thousands. Before, only Cow Retro had it, and ECU outlined in the text's own dimmed colour. Only the font, the calmer defaults and the size limits are Cow Retro's, and it adds up cleave crits apart. ECU keeps its Fountain, the faint 2X and the heal sparkles, in Verdana: it used to ask for IBM Plex Mono, and fell back to Times where that is missing. Icons touch their number, without a gap.

## Good to know

- The roster carries no HP. A character out of sight keeps its colours and says "Missing" in place of its bars: grey looked dead.
- The hub has no `window.character`, so "own numbers" means those of the watched character (`isMe` in `combatText.ts`).
- Motion, alpha, merge window and the `2X` backdrop use the theme's defaults until the user changes them (`themePrefs`). "AoE total motion" only exists for the Fountain motion.
- A number's `tag` is its skill (`skillWord`, or the client's own shout like STAB!); with names off it is kept without its text, since it also picks the icon. Where an AoE shows a number per mob, only the first has the tag. Numbers merge only with the same tag.
- **A hidden tab:** the HUD tick stops; `main.ts` feeds the trackers once a second instead (0.21.1). But the client updates `entities` only every 15 s there, so mobs that come and go in between would be missed. Trackers take what they need from socket packets (`onMonsters` in `sockets/hub.ts`).
- **Open menus:** a menu cannot leave the stacking layer of its panel or strip, so `chromeCss.ts` raises that layer while one is open. A new kind of menu goes into that `:has()` list.
- The paperdoll's body is the client's own `sprite()` HTML; only the weapon is placed by us, for the pose facing the viewer.
- JSX compiles to `e()` (`jsxFactory` in `tsconfig.json`), because React comes from the page. A `.tsx` file must import `e`. Fragments are not set up.
- **Text sharpness:** a themed text is drawn at the map's zoom times 1.5 (`textQuality` in `combatText.ts`, at most 5). Shown larger than drawn, it looks blurry.
- **Name sharpness:** map names are drawn at twice their size on screen (`fontSizeAt` in `nameplate/index.ts`) and rebuilt on every zoom. Stock draws all of them at 64 px, and shrinking that four times or more thins the letters.
- PIXI's WebGL lines do not close a polygon: repeat its first point, or one side of the outline is missing (`drawTag`).
- **Loops over labels** (`tickFootBurns`, `tickEffects`) ask for their next frame last, so one error freezes every label. The client destroys a dead mob's labels with it, and PIXI throws on reading a destroyed text: check `_destroyed` first.
- A new combat text stays hidden until the layout gives it a spot, or it flashes on the raw hit point first.
- Panel CSS is mostly `!important`: it has to beat inline styles and the panels' own later sheets.
- Skill icons are read back from a canvas, so their sheets must come from the page's own host.
- The roster's `online` is the time since login, so it changes in every refresh. Keep it out of `characterListKey`, or the strip is rebuilt every few seconds and flickers.
- Also fixed along the way, for both themes: switching characters on the same server used to clear the highlight in the strip.

## Checking a change

```
npm run build                                    # typecheck, bundle, sync ../enhance-comm-ui.js
npm run dev                                      # overlay on http://127.0.0.1:3927
node scripts/verify/capture-theme.mjs cow-retro  # [outDir] [font]; also try `ecu`
npx tsx --test $(find tests -name '*.test.ts')   # in Git Bash
```

- `capture-theme.mjs` uses the installed Chrome. It shoots the HUD, strip, settings, map names and a staged fight, then prints every combat text and page error. Run it for `ecu` too: that theme must not change.
- `npm test` finds no files on Windows with Node 20, since nothing expands its glob. Use the last command above.
- **The user checks the look in game.** They asked for build and tests only, no screenshots.
- **Speed:** measured with a staged fight in the overlay (12 mobs, 40 hits a second, changing HP) while switching off one part of the theme at a time by CSS. The overlay forces the slow canvas renderer; define `engine_mode` as `webgl` before the page loads. Last result: Cow Retro 17 to 29 fps, ECU 23 to 40, in a headless Chrome.
- Three tests fail, and fail the same on the maintainer's own 0.21.1: `bankCommands › builds bank_store script`, `mail command scripts › batches takes with pause between`, `mail filter + suggest › round-trips search options form to operators`.
- `disconnectOverlay` can fail when the computer is busy. It passes alone.

## Open

- No automatic merging of numbers for big crowds that are spread out: "Clump merge" only covers mobs on about the same tile. The maintainer may want more.
- Cow Retro is still a little slower than ECU in a heavy fight.
- The round minimap cuts off the corners. "Recenter" fits everyone into a square, so someone in a corner can end up outside the circle.
- The phone's bottom dock keeps ECU's look; only panels are themed there. The phone home screen loads without errors, but themed panels on a phone were not looked at.
- Mob HP bars on the map are still the stock client's.
- The dialogs and panels in `panelStyles.ts` were themed from their code and not looked at one by one.
- caracAL still runs its own copy of the combat text. Its `web/HANDOVER-COMBAT-TEXT.md` describes the port that is now done here.
