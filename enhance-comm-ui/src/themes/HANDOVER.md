# Themes: handover

ECU can change its look under **Settings → Comm UI → Theme**. `ecu` is the original look and the default. `cow-retro` is the first theme, ported from caracAL's live map (`web/` in the caracAL repo).

State on 2026-12-19, branch `feat/theme/retro-expansion`, version 0.22.0: everything below is built and checked in the overlay, which runs the real game client. It has **not** been seen on adventure.land yet.

## First thing to do

**Look at it live.** Either paste the built `enhance-comm-ui.js` from the repo root into Tampermonkey, or install `http://127.0.0.1:3927/dev.user.js` and run `npm run dev`. Keep only one ECU script enabled. Refresh `/comm`, pick Cow Retro, then watch a crowded fight and a switch between characters.

Cow Retro's combat text is built on `feature/ecu/combat-text-damage-status` (`560e66a`), which is merged into this branch.

## How a theme plugs in

ECU's components ask `activeTheme()` for a part, and draw their own look when the theme has none. The parts are listed in `types.ts` (`TTheme`).

| Part | What it replaces | Asked for in |
|---|---|---|
| `styles` | CSS, for everything that has a class | `src/host/theme.ts` |
| `UnitVitals` | Name row and HP / MP bars: unit frames, roster, enemies, bosses, threat | `ui/chrome/VitalsColumn.ts` |
| `CharacterHud` | Inside of a character's button in the bottom strip | `host/commChrome/characterChips.ts` |
| `combatText` | Wording, style, icons and position of floating numbers | `host/combatText.ts` |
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
| Slanted bar with the white trail | `components/StaggerBar` |
| Portrait, name row, unit frames | `components/Portrait`, `NameRow`, `UnitVitals` |
| Squad strip | `components/CharacterHud` |
| Combat text: free spots, wording, icons, white rim | `combatText/helpers/textLayout.ts`, `floaterLabel.ts`, `skinIcon.ts`, `dressFloater.ts` |
| Map names | `nameplate/index.ts` |
| When a font gets bold (shared by all themes) | `../helpers/themeFontWeight.ts` |

## Decisions the user made

- **Code style:** caracAL's `web/` conventions. JSX component folders, `helpers/`, `const/`, `T`-prefixed types, arrow functions, full names, prettier with single quotes and width 100 (`.prettierrc.json` here). Not ECU's nested `e()` calls.
- **Font:** a setting, never bundled, since a font may not be free. Empty means the game's pixel font. Light fonts are drawn bold; a font that is heavy by design, like Inpin Hongmengti, is left alone.
- **Strip:** follows a Zenless Zone Zero screenshot. One slanted black plate, the watched character first (A B C D, watching C, becomes C D A B), MP set into the lower right of HP, HP digits in a foot. Faces look sideways, centered, with the head over the plate's top edge. Name, level and server share one line and wrap.
- **HP colours:** green to yellow in the strip (from the screenshot), orange to yellow elsewhere (from caracAL).
- **Map names:** a slanted tag in the class's colour for own characters; outlined text for others, underlined in green while online. "Online" is the stock client's own sign: a player who is not AFK.
- **Combat text outline:** one dark outline in Cow Retro. The ECU theme keeps outlines in the text's own colour; do not mix the two up.

## Good to know

- The roster carries no HP. A character out of sight gets empty, dimmed bars, never a guess.
- The hub has no `window.character`, so "own numbers" means those of the watched character (`isMe` in `combatText.ts`).
- Alpha, merge window and the `2X` backdrop use the theme's defaults until the user changes them (`themePrefs`). AoE motion settings do nothing in Cow Retro, and its settings page says so.
- JSX compiles to `e()` (`jsxFactory` in `tsconfig.json`), because React comes from the page. A `.tsx` file must import `e`. Fragments are not set up.
- Skill icons are read back from a canvas, so their sheets must come from the page's own host.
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
- 1131 of 1132 tests pass. `bankCommands › builds bank_store script` already failed before this work.
- `disconnectOverlay` can fail when the computer is busy. It passes alone.

## Open

- Not checked on adventure.land.
- The phone's bottom dock keeps ECU's look; only panels are themed there. The phone home screen loads without errors, but themed panels on a phone were not looked at.
- Mob HP bars on the map are still the stock client's.
- Market, bank, mail and chat only got new colours, and were not checked one by one.
- caracAL still runs its own copy of the combat text. Its `web/HANDOVER-COMBAT-TEXT.md` describes the port that is now done here.
