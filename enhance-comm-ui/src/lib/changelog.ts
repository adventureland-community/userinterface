/**
 * Versioned What's New entries — newest first.
 * Bump by prepending an entry when shipping user-facing changes.
 * Users who already finished/skipped intro still see unseen entries.
 *
 * Structure per release (placement is the shape — no highlight flag):
 * - `highlights` → short teaser cards
 * - `features` → named deep-dives (cards + optional `points`)
 * - `items` → Also in this release (grouped by kind)
 */

export type ChangelogKind = "feature" | "fix" | "improve" | "ui";

/** Lead + detail card (Highlights, Also, intro overview). */
export type ChangelogCard = {
  label: string;
  detail: string;
  kind?: ChangelogKind;
};

/** Feature-section card — optional short sub-bullets. */
export type ChangelogFeatureCard = ChangelogCard & {
  points?: string[];
};

/** Deep-dive for a named feature — rendered after Highlights. */
export type ChangelogFeatureSection = {
  title: string;
  summary?: string;
  items: ChangelogFeatureCard[];
};

export type ChangelogEntry = {
  /** Stable id — usually package version for that ship. */
  id: string;
  /** Short heading shown in the modal (e.g. "0.8.0-alpha.1"). */
  title: string;
  /** One-line release blurb under the version title */
  summary: string;
  /** Display date — required, ISO calendar day (YYYY-MM-DD). */
  date: string;
  /** Short teaser cards at the top. */
  highlights?: ChangelogCard[];
  /** Named feature sections with card grids. */
  features?: ChangelogFeatureSection[];
  /** Also in this release. */
  items: ChangelogCard[];
};

/**
 * Feature overview shared by first-run intro and the baseline changelog entry.
 */
export const FEATURE_OVERVIEW: ChangelogCard[] = [
  {
    label: "Movable panels",
    detail:
      "Drag, lock, snap, and save layouts for desktop, tablet, and phone.",
    kind: "feature",
  },
  {
    label: "Combat HUD",
    detail: "Player and target frames, party roster, boss bars, and threat.",
    kind: "feature",
  },
  {
    label: "Farm",
    detail:
      "Nearby kill-pace chips, session gold, and chest loot — Details for tables and charts.",
    kind: "feature",
  },
  {
    label: "Damage meters",
    detail: "DPS and HPS windows, Inspector, Time Line, and report views.",
    kind: "feature",
  },
  {
    label: "Market",
    detail:
      "Browse, buy, sell, and join giveaways across live + catalog merchants — Travel when out of range.",
    kind: "feature",
  },
  {
    label: "Bank",
    detail:
      "Account vault browser with market-style search, packs, and type groups — Refresh reloads from the server.",
    kind: "feature",
  },
  {
    label: "Mail",
    detail:
      "Account inbox on /comm — read, search, Items inventory, compose, send and take while observing.",
    kind: "feature",
  },
  {
    label: "Command snippets",
    detail: "Observer COMMAND panel with saved CODE presets.",
    kind: "feature",
  },
  {
    label: "Instance HUD",
    detail: "Crypt, spider, tomb, and winter roster plus a compact run chip.",
    kind: "feature",
  },
  {
    label: "Ability Timeline",
    detail:
      "Icon rail for boss and add cooldowns, with optional Big Icon frames.",
    kind: "feature",
  },
  {
    label: "Minimap",
    detail:
      "Layoutable map with pan, zoom, and a solid / faint / clear background.",
    kind: "feature",
  },
];

/** Newest first. Prepend when releasing. */
export const CHANGELOG: ChangelogEntry[] = [
  {
    id: "0.22.1",
    title: "0.22.1",
    date: "2026-12-29",
    summary:
      "Farm counts only the kills your party gets credit for, and shows kills per minute, hour, and day.",
    highlights: [
      {
        label: "Kill counts you can trust",
        detail:
          "Farm no longer counts strangers' kills and despawns near you, and no longer misses monsters that die right after they appear.",
        kind: "fix",
      },
      {
        label: "Kill rates at a glance",
        detail:
          "The Farm panel now leads with total kills and kills per minute, hour, and day. Click it for the per-monster table.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Farm gold and loot work (opt-in)",
        detail:
          "They stayed empty, because viewers are never told about opened chests. Turn on Gold and loot in Farm details or Settings, and Farm compares your own fighters' purses and bags over a short extra connection, every minute by default.",
        kind: "fix",
      },
      {
        label: "Rates from the session start",
        detail:
          "Rates run from when you start observing or press Reset, so the first kills no longer show a huge rate.",
        kind: "fix",
      },
      {
        label: "Downtime only when idle",
        detail: "A long fight no longer counts as downtime just because nothing died yet.",
        kind: "fix",
      },
      {
        label: "Real Kills / min chart",
        detail: "The chart in Farm details now draws the kills that were counted.",
        kind: "fix",
      },
      {
        label: "New character, new session",
        detail:
          "Observing another character also resets Farm gold and loot, so the difference between two purses is not booked as income.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.22.0",
    title: "0.22.0",
    date: "2026-12-22",
    summary:
      "Theme architecture starting with Cow Retro, plus configurable portraits on unit frames.",
    highlights: [
      {
        label: "Themes & Cow Retro",
        detail:
          "Settings → Comm UI → Theme switches between ECU and Cow Retro at once, backed by a capability- and token-based theme system for adding future themes cleanly.",
        kind: "feature",
      },
      {
        label: "Unit frame portraits",
        detail:
          "Show or hide character and monster portraits per unit frame (Player, Target, Party, Enemies, Bosses) under Settings → Comm UI — works on both ECU and custom themes.",
        kind: "feature",
      },
      {
        label: "Cow Retro HUD & Paperdoll",
        detail:
          "Slanted HP/MP bars, round buff/debuff rings, squad-style character strip, round minimap, custom font picker, and paperdoll character preview with weapon glow.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Buff tooltip layering",
        detail:
          "Buff and debuff tooltips now stay cleanly above buff icons and overflow popups on all themes.",
        kind: "fix",
      },
      {
        label: "Kills per minute in the background",
        detail:
          "Also counts mobs that come and go while the hub tab is hidden or its drawing is paused.",
        kind: "fix",
      },
      {
        label: "Open menus stay on top",
        detail:
          "The server list, search suggestions, and other open menus no longer hide behind panels.",
        kind: "fix",
      },
      {
        label: "Watched character highlight",
        detail:
          "Switching between characters on the same server moves the highlight in the bottom strip instead of clearing it.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.21.3",
    title: "0.21.3",
    date: "2026-12-22",
    summary:
      "Combat text rework — separate AoE skill packs from AoE crowd farming, plus Own spot motion, skill icons, and per-debuff toggles.",
    highlights: [
      {
        label: "AoE skills vs. AoE crowd farming",
        detail:
          "Configure true AoE skills (cleave, shadowstrike, explosion/splash, 3-Shot/5-Shot/Fan of Knives volleys) independently from crowd damage grouping (Off, Clump radius, or By mob type).",
        kind: "feature",
      },
      {
        label: "Class-colored hits & Own spot motion",
        detail:
          "Party hits use the attacker's class color while mob hits stay white. Choose between Fountain arc or non-overlapping Own spot motion.",
        kind: "feature",
      },
      {
        label: "Skill icons, burn accumulator & debuff toggles",
        detail:
          "Show game skill icons (and optional skill names), keep burn totals under entity feet until expiry, and pick which debuffs appear in combat text.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Heal layering & crit watermark",
        detail:
          "Heal floats layer above damage sprays with source icons/sparkles; crits keep a gradient with a configurable 2X backdrop.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.21.2",
    title: "0.21.2",
    date: "2026-12-22",
    summary:
      "Players, Enemies, Server Info, and Map Info can now be closed and reopened like other HUD panels.",
    highlights: [
      {
        label: "Closable core HUD panels",
        detail:
          "Players, Enemies, Server Info, and Map Info now have an × close button and can be hidden or reopened from Layout.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.21.1",
    title: "0.21.1",
    date: "2026-12-19",
    summary:
      "Mail undo for any batch size, stop buttons on delete/refresh, faster full refresh and inbox responsiveness, custom date ranges, partial-stack filtering, and more reliable item takes.",
    highlights: [
      {
        label: "Undo for any batch delete size",
        detail:
          "Deleting any number of mails now gives a 5-second Undo window that restores rows back into their original positions.",
        kind: "improve",
      },
      {
        label: "Stop button & smarter batch delete",
        detail:
          "Stop an in-flight batch delete (restoring remaining mails) or cache refresh at any time. Mixed selections now skip untaken attachments instead of blocking the whole delete.",
        kind: "feature",
      },
      {
        label: "Faster mail refresh & snappier inbox",
        detail:
          "Full cache refresh pulls pages through a parallel worker pool and stops early once the inbox ends. Large inboxes stay responsive when checking boxes or filtering.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Partial stacks filter",
        detail:
          "New Partial scope pill and is:partial search operator to find untaken stackable items below their max stack size.",
        kind: "feature",
      },
      {
        label: "Custom date range & account search",
        detail:
          "Pick custom After / Before dates in the mail search form, and use from:me or to:me to match any character on your account.",
        kind: "feature",
      },
      {
        label: "Shift-click range select",
        detail:
          "Hold Shift while clicking mail checkboxes to select or clear a whole range at once.",
        kind: "improve",
      },
      {
        label: "More reliable mail item takes",
        detail:
          "Taking an attachment now verifies that inventory updated and automatically retries once if the first attempt didn't land.",
        kind: "fix",
      },
      {
        label: "Background tab tracking",
        detail:
          "Kills/min, gold/min, loot attribution, DPS meters, and timeline context now keep updating while the /hub tab is in the background.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.21.0",
    title: "0.21.0",
    date: "2026-12-15",
    summary:
      "Crafting Workbench with batch queue, Travel & Control window with click-to-move, batch shrine upgrades/compounds, smart multi-floor banking, batch dismantle, and cooperative bot pause.",
    highlights: [
      {
        label: "Crafting Workbench & Queue",
        detail:
          "Open the dedicated Crafting window from your bag to filter recipes by Bag + Bank, In Bag, or All, inspect ingredient counts and item keys, craft multiples at once, or queue several recipes in a single run.",
        kind: "feature",
      },
      {
        label: "Travel & Control + Click-to-Move",
        detail:
          "New Travel window in the action bar with Favorites, Doors, Maps, NPCs, Monsters, Town warp, Stop, and a Click-Move toggle that lets you walk or enter doors directly on the map.",
        kind: "feature",
      },
      {
        label: "Batch Upgrade, Compound & Bag Helper",
        detail:
          "Pick ready items straight from the bag toolbar and run batch upgrades or compounds in one pass with live progress, gold cost estimates, scroll/offering auto-buy, and bank-zone guards.",
        kind: "feature",
      },
      {
        label: "Smart Banking & Batch Withdraw",
        detail:
          "Withdraw multiple items from the bank with a live progress bar, and deposit items across all bank floors automatically into matching stacks or open slots.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Batch Dismantle",
        detail:
          "Dismantle multiple items or stackable quantities from a dedicated dialog showing expected outputs and gold cost.",
        kind: "feature",
      },
      {
        label: "Cooperative Bot Pause",
        detail:
          "Toggle a shared pause flag from the action bar or command panel so your character code can yield cleanly while you manage items or travel, with a one-time setup guide.",
        kind: "feature",
      },
      {
        label: "Market item keys",
        detail:
          "Catalog cards and trade swap rows now display item keys alongside names for faster scanning.",
        kind: "improve",
      },
      {
        label: "Bag Sort & empty-slot swaps",
        detail:
          "Bag Sort shows live progress and paces swaps to your ping. The Swap menu now includes empty bag slots.",
        kind: "improve",
      },
      {
        label: "Shrine scroll & offering reliability",
        detail:
          "Scrolls and offerings sort by grade/strength consistently and no longer mismatch as stack counts drop mid-batch.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.20.2",
    title: "0.20.2",
    date: "2026-12-02",
    summary:
      "1hp event bosses no longer flash the whole HP bar orange on every incoming shot.",
    highlights: [
      {
        label: "HP ghosts · 1hp bosses",
        detail:
          "Snowman and other 1-damage-only targets show a tiny amber in-flight mark per shot instead of painting predicted full damage across the bar.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.20.1",
    title: "0.20.1",
    date: "2026-11-28",
    summary:
      "Combat text fountains and callouts closer to NameplateSCT — clearer farms, louder status, smarter burn ticks.",
    highlights: [
      {
        label: "Fountain arcs",
        detail:
          "Normal hits arc out and fall back like NameplateSCT. Crits keep a short left/right fan so they do not stack in one column.",
        kind: "improve",
      },
      {
        label: "Status & miss callouts",
        detail:
          "EVADE, RESIST, GRR, FFT, FRENZY, and similar shouts rise straight up and read larger than digs.",
        kind: "improve",
      },
      {
        label: "Hit size by context",
        detail:
          "Number size follows what that target usually takes — high-level farms no longer make every dig huge. Burn ticks tint orange and scale with burn intensity.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Merged hits stay put",
        detail:
          "Rapid merged totals update in place instead of snapping back to the spawn point.",
        kind: "fix",
      },
      {
        label: "Heal floats",
        detail:
          "Heals and MP rise on a shorter vertical path so they do not compete with damage fountains.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.20.0",
    title: "0.20.0",
    date: "2026-11-27",
    summary:
      "Modern combat text with arcs, merged hits, and shield MP feedback — toggle under Settings → Drawings.",
    highlights: [
      {
        label: "Combat text",
        detail:
          "Hits and heals float with a clean rise, side arc, and spawn punch. Bigger hits read bigger, rapid hits on the same target merge, and crits show as one crumb (like −288 2X). Settings → Drawings → Combat text turns it off for stock Adventure Land floaters.",
        kind: "feature",
      },
      {
        label: "Shield & steal feedback",
        detail:
          "Mana Shield shows a blue −MP when it absorbs a hit. Aether Shield and Guardian's Oath restore float as +MP. Lifesteal and manasteal float on the attacker.",
        kind: "feature",
      },
    ],
    items: [],
  },
  {
    id: "0.19.5",
    title: "0.19.5",
    date: "2026-11-18",
    summary:
      "Cosmetic emote visibility in Settings — Off / Own / On globally and per skill, with Preview on the watched character.",
    highlights: [
      {
        label: "Emote visibility",
        detail:
          "Settings → Drawings → Emotes: Off, Own (watched/self), or On for everyone — as a default and per skill. Preview plays the real FX on who you are watching. Viewer-only; casting still works.",
        kind: "feature",
      },
    ],
    items: [],
  },
  {
    id: "0.19.4",
    title: "0.19.4",
    date: "2026-11-12",
    summary:
      "Follow keeps the watched character (or spectator home) centered — clear-observe no longer keeps a stale lock, and combat micro-moves no longer park them in a corner.",
    highlights: [
      {
        label: "Spectator home after clear observe",
        detail:
          "When you stop watching someone, the view homes onto the spectator position (including at the map rim) instead of staying stuck on the old Follow lock.",
        kind: "fix",
      },
      {
        label: "Follow stays centered in combat",
        detail:
          "Clicking a character, Center, or Follow sticks the camera on them briefly, and large drifts hard-snap instead of leaving the fight in a screen corner while they keep moving.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.19.3",
    title: "0.19.3",
    date: "2026-11-12",
    summary:
      "Clicking a character or Follow hard-centers them at the map edge instead of leaving them in a screen corner.",
    highlights: [
      {
        label: "Follow center on map edges",
        detail:
          "Watching someone on the map rim (or clicking their chip) puts them in the middle of the view. The Follow dead zone no longer parks them in a corner when they are near the edge.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.19.2",
    title: "0.19.2",
    date: "2026-11-11",
    summary:
      "Follow snaps onto the watched character after town, doors, and map changes instead of easing across the gap.",
    highlights: [
      {
        label: "Follow after town / map hops",
        detail:
          "Town, doors, and realm or map changes hard-snap Follow onto the watched character. Same-map town no longer leaves the camera easing from the old spot.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.19.1",
    title: "0.19.1",
    date: "2026-11-11",
    summary:
      "Phone Follow keeps the watched character on screen, Compound stops dropping observe mid-roll, and the phone bag keeps a full seven-column grid.",
    highlights: [
      {
        label: "Phone Follow framing",
        detail:
          "Follow recenters before the watched character walks into vision fog or under the dock. Standing still eases them back to center; map or realm hops snap the camera onto them again.",
        kind: "fix",
      },
      {
        label: "Compound while watching",
        detail:
          "Upgrade and Compound no longer blank the bag or drop observe mid-roll. Matching compound partners stay distinct when bag slots shuffle after a roll.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Phone bag grid",
        detail:
          "The bag sheet keeps all seven columns on one row without wrapping or clipping under the dock.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.19.0",
    title: "0.19.0",
    date: "2026-11-07",
    summary:
      "Farm replaces the old kill strip with nearby pace chips, session gold, and chest loot — plus optional map FPS / render-scale knobs for farm machines.",
    highlights: [
      {
        label: "Farm panel",
        detail:
          "Windows → Farm: compact nearby monster chips with kill pace, a gold spark, and Details tabs for kills, gold, and chest loot (ItemInstance tiles). Settings → Comm HUD → Farm glance sets chip grow direction, columns, and rows.",
        kind: "feature",
      },
      {
        label: "Experimental FPS cap",
        detail:
          "Settings → Comm UI → Experimental: fixed Off / 30 / 60 while focused, plus separate toggles to cap at 60 when the tab is hidden, when the window is blurred, and to pause draws when the map canvas is off-screen. Live draw rate shows under the controls. Defaults all off — host hooks, so treat as experimental.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Experimental map render scale",
        detail:
          "Same Experimental pane: optional ¾ or ½ PIXI resolution when an FPS cap is not enough. Zoom may look softer; set back to 1× if the map looks wrong.",
        kind: "feature",
      },
    ],
  },
  {
    id: "0.18.0",
    title: "0.18.0",
    date: "2026-11-05",
    summary:
      "Play Comm UI on a phone: Material dock, home pages, thumb-sized app sheets, free camera with FOV zoom, and denser class-tinted nameplates. Desktop also gets sell-to-vendor, batch shrine buys with a lucky upgrade slot, and richer new-mail alerts.",
    highlights: [
      {
        label: "Phone dock and home pages",
        detail:
          "Character and Server sit on the bar. Swipe the center band between Home, Players, and Coop. Apps opens from the center button or a swipe up. Character shows level, class, RIP, and realm; Server shows players and ping. Unread mail shows on Apps and the Mail tile.",
        kind: "feature",
      },
      {
        label: "Phone gestures and shade",
        detail:
          "Edge swipe goes back. Pull down the shade for quick HUD toggles plus Mail and Chat rows. Stock topleft frost and the old action icon row stay hidden so the map stays clear.",
        kind: "feature",
      },
      {
        label: "App sheets for thumbs",
        detail:
          "Command, Mail, Bag, Bank, Market, Chat, and Settings open as bottom sheets above the dock. Swipe the title or tap Done to close. Corner expand matches the dark window chrome and toggles full sheet vs restored size. Lists keep the sheet: Mail is list-first, Market puts the catalog first, Bank and Market swipe between pages with labeled prev/current/next. Chat swipes between server conversations; PMs stay in the Chats drawer. Bag asks you to observe first and keeps a full 7-column grid.",
        kind: "feature",
      },
      {
        label: "Free camera and FOV zoom",
        detail:
          "Look around without changing sprite scale. Desktop: WASD or arrows, drag on the map, mouse wheel or Map out·in. Phone: on-screen stick, pinch, and always-on FOV out/×/in. Wheel and pinch zoom toward the cursor (or pinch midpoint) so the view does not drift once you are zoomed out. Zoom-out stops when the map buffer cannot grow further instead of sliding sideways. Center snaps once onto the watched character; Follow keeps them framed until you pan or zoom. Vision fog marks the server entity window around who you are watching (or yourself), or the static spectator when nobody is watched — it follows that subject, not the free camera. Map or realm hops re-home the camera.",
        kind: "feature",
      },
      {
        label: "Ghost nameplates",
        detail:
          "One denser class-tinted band under white Consolas text so names hold on desert sand and light stone. Desktop keeps a heavy black stroke; phone relies on the plate (no speckled stroke over the letters). On bright ground the plate densifies further. Name scale snaps to whole steps when you zoom so glyphs stay crisp. Phone keeps plates near stock size; desktop zoom-out stays readable without covering the map. NPCs stay white on charcoal. HP, MP, and stands are unchanged.",
        kind: "ui",
      },
      {
        label: "Touch item actions",
        detail:
          "Long-press bag, gear, bank, or trade slots for the same action sheet as a desktop right-click. Tap still opens item info.",
        kind: "feature",
      },
      {
        label: "Sell to vendor",
        detail:
          "From the bag menu, Sell to vendor… sells for NPC gold with quantity and confirm. Computers sell in place; otherwise you walk to the nearest gold merchant on the map (for example Gabriel). Locked items and shells stay disabled.",
        kind: "feature",
      },
      {
        label: "Batch upgrade / compound",
        detail:
          "In the shrine dialog, turn on Batch to run every matching bag copy one by one (Upgrade all N, or Compound all sets of 3). Matches name, level, and title (shiny / glitched / plain). Shows how many scrolls and offerings the batch will use versus what you have. Optionally buy more of the selected scroll/offering from an NPC after bag stock runs out (capped by gold). The inventory highlights those peers while batch is on. Failures skip to the next copy instead of closing the dialog.",
        kind: "feature",
      },
      {
        label: "Lucky upgrade slot",
        detail:
          "Per character in Upgrade: turn on Use lucky slot and pick a bag index. Single and batch upgrade swap the target into that slot first. Compound ignores lucky slots. The bag cell keeps a green outline and clover while you watch the character.",
        kind: "feature",
      },
      {
        label: "New-mail toast with who and what",
        detail:
          "When Mail is closed, new-mail toasts list who sent what to whom with attachment icons. The unread badge stays on the mail control (and on phone Apps). The in-panel banner shows the same preview.",
        kind: "improve",
      },
      {
        label: "Shrine outcomes and Mass Production",
        detail:
          "Upgrade and Compound wait through Rolling… instead of treating a bag placeholder as a fail. Higher level means success; an empty slot means fail. Merchants can auto-cast Mass Production / Mass Production PP before the shrine action when the buff is missing (on by default).",
        kind: "fix",
      },
      {
        label: "Wheel zoom stays on the map",
        detail:
          "Desktop wheel or trackpad FOV zoom only when the cursor is on the game world. Scrolling Mail, Attach caps, and other lists no longer zooms the map. Turn wheel zoom off entirely under Settings → Comm UI → Controls if a laptop trackpad fights you.",
        kind: "fix",
      },
      {
        label: "Install on phone from desktop",
        detail:
          "Settings → Comm UI on desktop: copy or scan the userscript URL, Tampermonkey store QR cards for iOS / Edge / Firefox, and optional LAN install while developing. That section hides when ECU is already running on the phone.",
        kind: "feature",
      },
      {
        label: "Phone fullscreen",
        detail:
          "Apps → Full drops the browser chrome on supported Android browsers so the world can use the taller screen. Exit Fullscreen to leave.",
        kind: "feature",
      },
    ],
    features: [
      {
        title: "Phone chrome",
        summary: "Dock, shade, sheets, and first-run guidance.",
        items: [
          {
            label: "Notification shade",
            detail:
              "Pull down for meters, layout, and settings shortcuts, plus Mail and Chat notification rows. More expands the quick-settings band.",
            kind: "feature",
          },
          {
            label: "Lite HUD on phone",
            detail:
              "Phone boots with a quieter HUD: timelines, minimap, paperdoll, events, bag, and unit frames stay closed until you reopen them from Menu.",
            kind: "improve",
          },
          {
            label: "Guided tours on phone",
            detail:
              "First-run welcome and Observe / Apps / Server / Layout tours fit the handset. Character pick opens the Character sheet so you can tap a name without a giant card in the way.",
            kind: "fix",
          },
        ],
      },
      {
        title: "Camera and map",
        summary: "Look around and zoom without breaking sprites or vision.",
        items: [
          {
            label: "Stick and Center / Follow",
            detail:
              "Phone stick defaults to the right for a right thumb; flip side on the compact track row or in Settings → Controls. Light nudges crawl, rim is full speed. Center / Follow and FOV sit above the stick so they clear the Home / Players pager. Center is a one-shot snap; Follow tracks until you pan.",
            kind: "feature",
          },
          {
            label: "Players page",
            detail:
              "Party roster scrolls in a capped band with narrower chips and Show / Buffs in flow. Player and target frames stack full width above the dock.",
            kind: "ui",
          },
        ],
      },
    ],
    items: [
      {
        label: "Settings layout",
        detail:
          "Performance pane is gone. HUD density and hide meters live under Comm HUD; world overlays under Drawings; mobile install FAQ under Comm UI. Left-nav categories fold out jump links.",
        kind: "improve",
      },
      {
        label: "Soft keyboard and chat chrome",
        detail:
          "Expanded chat lifts with the on-screen keyboard instead of leaving a dead pad under compose. Server page dots stay small circles.",
        kind: "fix",
      },
      {
        label: "Phone paperdoll close",
        detail:
          "Locked panels on phone keep a corner × so paperdoll, bag, and tips stay dismissible without arrange hover chrome.",
        kind: "fix",
      },
      {
        label: "Take before delete on received mail",
        detail:
          "Received mail with an untaken attachment cannot be deleted until you take it. Sender copies can still be hidden.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.17.3",
    title: "0.17.3",
    date: "2026-11-04",
    summary:
      "CX Jars with different sealed cosmetics no longer merge in Bank and Market, and tips show the real Empty / cosmetic payload.",
    highlights: [
      {
        label: "CX Jar · stack identity",
        detail:
          "Bank overview, Market bag/stand collapse, and listing groups key on ItemInfo.data (same rule as can_stack / al-data-explorer) so different cosmetics stay separate.",
        kind: "fix",
      },
      {
        label: "CX Jar · tip + icon",
        detail:
          "Cooltips pass data into stock render_item (Empty / Anomaly vs sealed look). Filled jars show the cosmetic with a bottom-left jar chip (al-data-explorer CxJarItemSprite).",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.17.2",
    title: "0.17.2",
    date: "2026-11-04",
    summary:
      "Mail Refresh drops soft-merge orphans and clears stuck Claim settling so Items matches live pull_mail.",
    highlights: [
      {
        label: "Mail Refresh · orphan prune",
        detail:
          "When Refresh exhausts the inbox, ECU drops cache rows never seen on any pulled page — stuck Settling electronics (and inflated 3109 vs live counts) no longer survive Refresh.",
        kind: "fix",
      },
      {
        label: "Mail taken · clear Settling",
        detail:
          "Patching a row with live taken:true clears optimistic takenPending so Items / caps stop counting already-claimed attachments.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.17.1",
    title: "0.17.1",
    date: "2026-11-03",
    summary:
      "Boss in-bar buff cooltips work again, and Upgrade scroll tiles offer None for primstack.",
    highlights: [
      {
        label: "Boss bars · buff cooltips",
        detail:
          "Hovering in-bar buffs/debuffs shows the effect Comm cooltip again — the unit tip and native Click to target title no longer steal the hover.",
        kind: "fix",
      },
      {
        label: "Upgrade · scroll None",
        detail:
          "Scroll tiles include None so you can run offering-only / primstack upgrades without a scroll.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.17.0",
    title: "0.17.0",
    date: "2026-11-03",
    summary:
      "Boss-bar TTK and phase cooltips, in-flight HP ghosts, mail matching → free own, and bag/paperdoll item cooltips.",
    highlights: [
      {
        label: "Boss bars · TTK + phases",
        detail:
          "Each boss shows time-to-kill from the 10s damage window. HP-track phase marks (spawn waves, ability thresholds like Rime Shell) open Comm cooltips. Buffs, aggro, and HP% sit flat in the bar on the right.",
        kind: "feature",
      },
      {
        label: "HP bars · incoming ghosts",
        detail:
          "Amber in-flight damage on remaining (red) HP; green in-flight heal in the missing (black) track. Ghosts clear when the hit lands — the bar already moved.",
        kind: "feature",
      },
      {
        label: "Mail matching → free own",
        detail:
          "Bag right-click queues matching slots, fills To with own characters that still have attach room, and shows a compose summary plus a clear Send blocker when To is missing or a recipient is at cap.",
        kind: "feature",
      },
      {
        label: "Item cooltip · bag + paperdoll",
        detail:
          "Filled bag slots and paperdoll gear open the stock render_item Comm cooltip. Native browser titles are stripped so only the Comm tip shows.",
        kind: "improve",
      },
    ],
    features: [
      {
        title: "Combat HUD",
        summary: "Boss bars and unit vitals.",
        items: [
          {
            label: "Boss bars · flat in-track meta",
            detail:
              "Buffs, aggro, and HP% sit inside the bar on the right with no nested plate. Icons are larger and bare; duration chips stay on hover only.",
            kind: "ui",
          },
          {
            label: "Boss bars · TTK",
            detail:
              "Time-to-kill from the 10s damage window on that target, just right of the name. HP% stays flush on the right edge.",
            kind: "feature",
          },
          {
            label: "Boss bars · phase cooltips",
            detail:
              "Every HP-track phase mark opens a Comm cooltip with the phase % and G skill/monster explanation.",
            kind: "feature",
          },
          {
            label: "HP bars · incoming ghosts",
            detail:
              "Summed in-flight projectile damage (amber on red) and heal (green in black). Cleared on hit — no post-land flash.",
            kind: "feature",
          },
        ],
      },
      {
        title: "Mail",
        summary: "Compose jobs, caps, and cooltips.",
        items: [
          {
            label: "Bag mail menu hierarchy",
            detail: "Mail this · Mail all matching · Mail matching → free own.",
            kind: "ui",
          },
          {
            label: "Mail matching → free own only",
            detail:
              "The bag job replaces To with characters that still have attach room — sticky / full own chips are not kept or assigned.",
            kind: "fix",
          },
          {
            label: "Compose To · sender 20",
            detail:
              "OWN suggestions, To chips, and attach To options show N/20 from your account. Add own (free) still fills the To pool manually.",
            kind: "fix",
          },
          {
            label: "Clear / Cancel compose",
            detail:
              "Clear empties the draft in place. Cancel clears and returns to the list (sticky last-To is reset too).",
            kind: "ui",
          },
          {
            label: "Compose queue · bag highlight",
            detail:
              "Inventory slots queued on the mail compose draft get a blue outline so you can see what is already attached.",
            kind: "ui",
          },
          {
            label: "From others filter",
            detail:
              "Scope chip + search option for mail addressed to your characters from other players (excludes self-mail). Scope chips sit under the search field.",
            kind: "feature",
          },
          {
            label: "Mail compose · gold as M/k",
            detail:
              "Send cost and observed gold use compact amounts (3.60M, not 3600k). Hover the cost line for the exact gold total.",
            kind: "ui",
          },
        ],
      },
    ],
    items: [
      {
        label: "Cooltip · no native title stack",
        detail:
          "Bag, paperdoll, mail item tiles, and bank slots strip browser title= so only the Comm item cooltip shows on hover.",
        kind: "fix",
      },
      {
        label: "Upgrade / Compound · buy scrolls",
        detail:
          "When a compatible scroll or offering is sold by an NPC and missing from the bag, the shrine dialog shows a BUY tile (gold price). Confirm buys first — computer works anywhere; otherwise travel to the vendor, then the shrine.",
        kind: "feature",
      },
    ],
  },
  {
    id: "0.16.1",
    title: "0.16.1",
    date: "2026-11-03",
    summary:
      "Compose To shows own-character mailbox fills so a full inbox is obvious before you send item mail.",
    highlights: [
      {
        label: "Compose To · mailbox fills",
        detail:
          "OWN suggestions, selected To chips, and attach To options show N/200 (or N+/200 while older pages load). Warn/full tint when a character is near or at the attach cap.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.16.0",
    title: "0.16.0",
    date: "2026-10-30",
    summary:
      "Shared Comm cooltips for items, buffs, aggro, and fear — richer G + live entity.s data, readable monster portraits, and courage X/Y.",
    highlights: [
      {
        label: "Shared cooltip shell",
        detail:
          "One HUD hover tip for items (stock render_item), buffs (explanation/stats/From/Remaining), aggro spark, and fear/CC badges. Unit/party vitals tips sit on HP/MP only so they do not steal buff hovers.",
        kind: "feature",
      },
      {
        label: "Buff · aura · hunt tips",
        detail:
          "Citizen auras resolve Kane/Angel from G.npcs + live stats. From leads; same-owner mluck shows Strong and a lock when you cannot override. Monsterhunt shows target name + sprite.",
        kind: "improve",
      },
      {
        label: "Aggro · fear courage X/Y",
        detail:
          "Physical / Magical / Pure show as aggro/capacity (e.g. 3/2). Overrun tints red. Aggro tip lists mobs with readable 40×50 sprites.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Shared cooltip · item + buff hover",
        detail:
          "One Comm cooltip shell for HUD hover. Items show the stock render_item card on hover; buffs keep explanation/stats/From with live Remaining. Unit/party vitals tips sit on HP/MP only; aggro and fear/CC badges get their own rich tips.",
        kind: "improve",
      },
      {
        label: "Citizen / aura buff tips",
        detail:
          "Citizen auras (Kane luck, Angel gold, …) resolve G.npcs + live entity.s — tip shows Kane's Aura (Aura), luck/gold, From, and stay-nearby copy. Player auras with attr0 (sanguine, beekeeper) keep G.explanation and live attribute values under kind Aura.",
        kind: "improve",
      },
      {
        label: "Buff tip · From first · mluck lock",
        detail:
          "Buff cooltips lead with From, then Strong for same-owner mluck. If another merchant cannot override it, Strong shows locked with a lock mark.",
        kind: "improve",
      },
      {
        label: "Fear tip · aggro/courage X/Y",
        detail:
          "Fear cooltip shows Physical / Magical / Pure as aggro÷courage (e.g. 3/2) so you see which pool is overrun; the old Aggro P/M/U dump is gone when pools are known.",
        kind: "improve",
      },
      {
        label: "Aggro tip · courage capacity",
        detail:
          "Aggro spark cooltip uses the same X/Y pools (e.g. Physical 2/5) when the framed player's courage can be estimated.",
        kind: "improve",
      },
      {
        label: "Monsterhunt tip · target + icon",
        detail:
          "On The Hunt (and kill quests) show the live target from entity.s.id via G.monsters — e.g. Defeat 5 Goos and return, Target with monster sprite, plus kills left.",
        kind: "improve",
      },
      {
        label: "Aggro tip · mob sprites",
        detail:
          "Aggro spark cooltip lists each mob with its monster sprite beside the name, not text alone. Portraits render at stock 40×50 so they stay readable on the dark tip.",
        kind: "improve",
      },
      {
        label: "Smaller frame buff icons",
        detail:
          "Player/target frame effect icons default to 22px so more buffs fit without crowding the vitals row.",
        kind: "ui",
      },
    ],
  },
  {
    id: "0.15.0",
    title: "0.15.0",
    date: "2026-10-28",
    summary:
      "Bag right-click Exchange, Dismantle, Craft, Upgrade, and Compound — bag stock only, with range/computer gating and scroll/offering pickers.",
    highlights: [
      {
        label: "Craft · Exchange · Dismantle",
        detail:
          "Right-click a bag item: Exchange (e), Dismantle (recipe or compound split), Craft recipes that use it. Runs on the watched character via auto_craft / exchange / dismantle. Computer skips range; otherwise smart_moves within 400px of craftsman / exchange / quest NPC.",
        kind: "feature",
      },
      {
        label: "Upgrade · Compound shrine",
        detail:
          "Bag Upgrade… / Compound… opens a Discord-bot-style trial card (+N → +N+1, INPUT / USED, rough ~chance from your picks). Selected bag slots glow gold; empty INPUT/USED slots are clickable to pick from tiles or the bag. Roll/grace stay off. Confirm runs on the character; travels without a computer.",
        kind: "feature",
      },
      {
        label: "Bag-only · explicit withdraw",
        detail:
          "Craft only when reagents are already in the bag (single-slot qty like auto_craft). If bank can cover the gap, Withdraw ingredients… pulls via bank_retrieve — it does not craft for you. Upgrade/Compound similarly need scroll (and partners) in bag first.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Craft recipe chips · gold · shortfalls",
        detail:
          "Craft rows show product + ingredient icons (have/need), recipe gold (· 180k), and named gaps — (need Fire Essence), (Fire Essence in bank), or (need gold) — instead of a vague (missing).",
        kind: "improve",
      },
      {
        label: "Dismantle (n/a) explanation",
        detail:
          "Upgrade gear without a recipe and +0 compound gear show a disabled Dismantle row with why, instead of a silent omission.",
        kind: "improve",
      },
      {
        label: "Shrine tile keys · BEST scroll",
        detail:
          "USED and scroll/offering tiles show item keys; grade-matched scrolls get a stronger BEST badge.",
        kind: "ui",
      },
      {
        label: "Shrine ~chance honesty",
        detail:
          "Chance shows scroll/offering keys under ~% and a local · not calculate note — observer never sees character game_log.",
        kind: "ui",
      },
      {
        label: "Shrine stay-open · Enter on low odds",
        detail:
          "Confirm watches bag sync and rebinds to the next level on success (keeps scroll/offering when still in bag); timeout offers Refresh bag. Enter confirms only when ~chance is under 50% (Esc always cancels).",
        kind: "improve",
      },
      {
        label: "Send to… submenu",
        detail:
          "Nearby trade-send targets live under one Send to… flyout (name · distance · bag space) instead of a long top-level list.",
        kind: "ui",
      },
    ],
  },
  {
    id: "0.14.1",
    title: "0.14.1",
    date: "2026-10-27",
    summary: "Bank header shows used, free, and total vault slots after gold.",
    highlights: [
      {
        label: "Bank slot counts",
        detail:
          "After bank gold: used · free · total across official packs (hover for filled/total). Same capacity math as Pack titles.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.14.0",
    title: "0.14.0",
    date: "2026-10-27",
    summary:
      "Mail take settle sync for deep inbox rows, full in-place cache Refresh with progress, and Items Take / Clear UX.",
    highlights: [
      {
        label: "Take settle · deep cache",
        detail:
          "After Take, ECU re-pulls the skip-cursor pages that hold those mail ids and patches taken / mailclaim_* onto the soft-merged cache — no more stuck Claim settling on claws past the newest 40.",
        kind: "fix",
      },
      {
        label: "Refresh whole warmed cache",
        detail:
          "Refresh soft-merges the head, then re-verifies every loaded page in place (parallel batches). Activity / Status show pages done, rate, and ETA — list stays visible while it runs.",
        kind: "improve",
      },
      {
        label: "Items Take · Clear",
        detail:
          "Clear selection whenever anything is checked. Take with no checks claims one (opened row if takeable, else first); each untaken row has its own Take. Check boxes still drive Take N.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.13.0",
    title: "0.13.0",
    date: "2026-10-27",
    summary:
      "Mail Items inventory — bank-style overview of attachments scattered across the inbox, wired into attach caps.",
    highlights: [
      {
        label: "Mail Items mode",
        detail:
          "Toolbar Messages | Items. Untaken attachments merge by name / level / title across mails (like Bank All). All or By recipient; click a tile for those mails plus Take / Select.",
        kind: "feature",
      },
      {
        label: "Caps → Items",
        detail:
          "Attach caps card and Details modal: View items jumps to Items · By recipient and scrolls that character into view. Handy when someone is over the 200 attach cap.",
        kind: "improve",
      },
      {
        label: "Items Select all",
        detail:
          "In Items mode, Select stack N targets the highlighted tile; with no tile selected it selects every untaken attachment in the filter (not plain letters).",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Incomplete inventory banner",
        detail:
          "When older mail pages are still unloaded, Items shows that totals are cache-only (same honesty as caps 47+/200).",
        kind: "ui",
      },
    ],
  },
  {
    id: "0.12.0",
    title: "0.12.0",
    date: "2026-10-21",
    summary:
      "Events + world zoom on /hub, quieter vision fog, and mail caps / Settling aligned with upstream.",
    highlights: [
      {
        label: "Events on /hub",
        detail:
          "Clock opens the Events schedule. Blessing / season / live chips open stock guides or `emonster_click` from `G` — no per-event ECU allowlist.",
        kind: "feature",
      },
      {
        label: "World zoom + vision fog",
        detail:
          "Map chip `out ×N in` (wheel syncs; click `×N` resets to default ×2). Zoomed-out view softly dims outside the server entity window over the camera viewport (not map geometry, no cyan outline). Hole follows the live watched entity, then self, then camera. Integer scale 1–3; boot heals bad fractional cookies.",
        kind: "feature",
      },
      {
        label: "Mail attachment caps",
        detail:
          "Compact Attach caps card (`3 full · 1 near` + observed/worst meter). Details opens a modal of every owned character with Full / Near / Holding / Clear filters. Caps are per character (200 untaken, 20 from one sending account) — not one account-wide 200. Compose uses the same breakdown.",
        kind: "improve",
      },
      {
        label: "Mail take · Settling",
        detail:
          "Upstream `mailclaim_*` tokens no longer look like “Ready to take”. Claims show Settling until `taken === true`; `can_take` gates Take for the recipient.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "React CDN fallbacks",
        detail:
          "If unpkg times out, ECU tries jsDelivr then cdnjs (production React 18 builds) so the HUD can still mount.",
        kind: "fix",
      },
      {
        label: "Item level pips + title borders",
        detail:
          "ItemInstance level badges use stock letters/colors (X/Y/Z, V/S/R, booster A–E). Title borders recolor stock frames and wrap sheet fallbacks when `item.p` is set.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.11.2",
    title: "0.11.2",
    date: "2026-10-07",
    summary: "Party roster: Show Party/All, and solo parties wrap side-by-side.",
    highlights: [
      {
        label: "Roster Show · Party",
        detail:
          "Hover the party panel for Show · All/Party and Buffs · … chips (overlay, no extra row). Party keeps your group (or just you when unpartied) so towns and event bosses don’t fill half the screen.",
        kind: "feature",
      },
      {
        label: "Solo parties wrap",
        detail:
          "One-member parties sit in a wrapping row instead of stacking a full-height block each. Multi-member groups stay as before.",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.11.1",
    title: "0.11.1",
    date: "2026-10-05",
    summary: "Meter ranks 10+ stay on one line (coop and every other bar list).",
    highlights: [
      {
        label: "Meter rank wrap",
        detail:
          "Double-digit ranks no longer shove the name onto a clipped second line. Same bar-row CSS for coop_v2 and DPS — the old 2.75ch column was still too tight for “10.”.",
        kind: "fix",
      },
    ],
    items: [],
  },
  {
    id: "0.11.0",
    title: "0.11.0",
    date: "2026-09-27",
    summary:
      "Market Trade Offers: browse, swap, and post item-for-item stands after adventure.land’s 27/09 deploy.",
    highlights: [
      {
        label: "Trade Offers in Market",
        detail:
          "Live stands can ask for an item instead of gold (slot.want). Catalog and Focus keep those listings, Trades facet / is:trade filters them, and Swap completes trade_swap when you have a matching bag stack.",
        kind: "feature",
      },
      {
        label: "Post from Market You",
        detail:
          "Select a bag stack → Trade offer (or bag menu Offer for trade… / Ctrl+drag onto an empty stand slot). Pick what you want, optional min level / title / qty, then trade_offer lists it.",
        kind: "feature",
      },
      {
        label: "Live client 27/09",
        detail:
          "adventure.land v17397 shipped rare monsters, accessories, Trade Offers, and new conditions. ECU no longer drops want-slots as invalid (they have no gold price).",
        kind: "fix",
      },
      {
        label: "Catalog keeps want",
        detail:
          "pull_merchants already returns slot.want; Market was stripping tradeOffer/want when writing the rid cache, so Trades looked empty and Focus showed price-0 sells. Cache round-trip and Focus Trades strip keep swap info.",
        kind: "fix",
      },
      {
        label: "No fake free sales",
        detail:
          "Listings with price 0 and no want are dropped (not Buy best · 0). Live soft sync that omits want no longer downgrades a known trade offer.",
        kind: "fix",
      },
      {
        label: "Factory reset",
        detail:
          "Settings → Comm UI → Reset everything… clears ECU localStorage/session keys plus market, mail, bank, and meter IndexedDB caches, then reloads. Leaves your adventure.land account alone.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Trades facet",
        detail:
          "Market All | Selling | Buying | Giveaways | Trades. Search is:trade / is:swap / is:offer.",
        kind: "ui",
      },
      {
        label: "Focus Trades strip",
        detail:
          "Item Focus groups trades by merchant: one Travel card, ratio lines underneath (same ratio at different stack sizes collapses with ×N). Icons show the reduced ratio qty.",
        kind: "ui",
      },
      {
        label: "Stand tips",
        detail:
          "Own trade-offer cells show & and delist like other listings; foreign ones Swap when your bag matches want.",
        kind: "ui",
      },
    ],
  },
  {
    id: "0.10.1",
    title: "0.10.1",
    date: "2026-09-23",
    summary:
      "Disconnect banner no longer false-fires on slow character switches; reconnect clears it and click reopens the socket.",
    highlights: [
      {
        label: "Disconnect on character switch",
        detail:
          "Observer / server hops call init_socket and briefly drop the socket. ECU suppresses DISCONNECTED for that reconnect (up to ~25s) so Asia-slow handshakes do not paint a false banner. Unexpected drops wait 10s; server kicks still show immediately.",
        kind: "fix",
      },
      {
        label: "Clear when connected",
        detail:
          "A live socket removes the ECU banner and any leftover stock disconnect overlay — no page reload required after a late handshake.",
        kind: "fix",
      },
      {
        label: "Click reconnects the socket",
        detail:
          "Click anywhere calls init_socket (with the last observe secret when known) instead of refreshing the whole page.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Intentional reconnect suppress",
        detail:
          "Wrapping init_socket marks a reconnect in flight so character chips, server picker, bag Refresh, and observe-follow do not trip DISCONNECTED mid-handshake.",
        kind: "fix",
      },
      {
        label: "Longer unexpected-drop grace",
        detail:
          "Reason-less socket loss outside a reconnect waits 10s before the banner (was 2s).",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.10.0",
    title: "0.10.0",
    date: "2026-09-15",
    summary:
      "Market hub replaces Trade, account Bank browser with market-style search, and observe-follow across servers.",
    highlights: [
      {
        label: "Market hub",
        detail:
          "You (bag + stand) | item grid | Focus. Chrome Market button; inspecting a merchant opens Market on them. Trade panel is gone.",
        kind: "feature",
      },
      {
        label: "Account Bank",
        detail:
          "Chrome Bank button loads the shared account vault via load_bank. Search like Market (shared ⌕ field), All / Packs / Types / Ready (Combine·Craft × Ready·Almost), explorer sort (Category / Quantity / Stack), merged stacks, expand, IndexedDB cache + Refresh what-changed.",
        kind: "feature",
      },
      {
        label: "Live + catalog",
        detail:
          "Nearby entities merge with pull_merchants. Live slots win in vision; catalog-only stands stay visible with Travel.",
        kind: "feature",
      },
      {
        label: "Travel + follow",
        detail:
          "Out-of-range Travel does change_server then smart_move. Comm re-observes when your watched character hops realms so Market Travel stays usable.",
        kind: "feature",
      },
    ],
    features: [
      {
        title: "Market",
        summary: "Trade panel retired — Market is the only trade surface.",
        items: [
          {
            label: "Browse grid",
            detail:
              "Grouped listings with sell/buy/give counts, dual and arb borders (arb only when sell/buy labels differ), favorites (★ pin + filter), Arb sort by buy−sell when both sides are priced, Giveaways facet / is:giveaway.",
            kind: "feature",
          },
          {
            label: "Focus + stand",
            detail:
              "Offer cards with merchant, server · map, qty, distance; Join on giveaways; Pack/All stand stacking. Foreign sales: primary Travel/Buy plus ⋯ (or right-click) for Mirror / Undercut. Your offers: Reprice + ⋯ Delist.",
            kind: "feature",
          },
          {
            label: "Focus giveaways strip",
            detail:
              "Gives sit in their own list above Sells | Wants instead of a third column. Offer cards show minutes left and a clickable N in entrant count that opens the participant list.",
            kind: "ui",
          },
          {
            label: "Stand Pack free-slot qty",
            detail:
              "Pack mode empty stand cell shows how many free slots remain (same qty badge as items).",
            kind: "ui",
          },
          {
            label: "You — bag actions",
            detail:
              "Select a bag stack → List (price dialog → first empty trade slot), Giveaway (quantity + duration in one dialog), Deposit (bank_store into open vault), or Buy order (wishlist). Click bag or stand to focus that item (Shift+click stand for tip). Stand cells still support drop-to-list, Shift+drop giveaway, and RMB reprice/delist.",
            kind: "feature",
          },
          {
            label: "Search + filters",
            detail:
              "Query tokens (item: / merchant: / map: / is:), afford, near (live entities), party merchants, compact gold (k/M/B). Grid / Focus / Bag show vault qty (gold bank badge) from a shared load_bank cache.",
            kind: "feature",
          },
          {
            label: "Price dialog market context",
            detail:
              "List / wishlist / reprice prompts show Market catalog sell low and want high (from the merchant cache) plus chips; wishlist defaults prefer catalog sell low. Quantity prompts show a compact Market hint when the item is in cache.",
            kind: "improve",
          },
          {
            label: "Market & Bank tours",
            detail:
              "First open of Market or Bank runs a spotlight tour. Bank covers observe, Refresh, search, All/Packs/Types/Ready (Packs + Ready body demos), sort, and withdraw-with-travel. Market covers observe, You, search, grid, Focus. Settings → Comm UI lists every tour with Replay and Reset.",
            kind: "feature",
          },
        ],
      },
      {
        title: "Mail",
        summary: "Inbox search covers the full warmed cache.",
        items: [
          {
            label: "Search while warming",
            detail:
              "Typing a query (e.g. citrus) burst-fetches older pull_mail pages until the inbox is complete — matches are no longer limited to the first ~40 loaded rows. Empty results show “fetching older mail…” while hasMore. Bare item-id attachment payloads parse again; item:/free-text also match G.items display names.",
            kind: "fix",
          },
          {
            label: "Delete / cache correctness",
            detail:
              "Soft-delete finalizes the prior undo batch before starting another; removals stay memory-only until delete_mail succeeds; pagehide/panel close flush pending deletes. API {failed:true} is treated as failure. Skip-cursor is no longer rewritten from list length after mid-list deletes. Send keeps draft + bag snap until looks_sent. Bootstrap no longer invents unread from X.unread. To me/From me ignore empty roster; sent dates normalize to ISO; IDB account key pins/migrates.",
            kind: "fix",
          },
        ],
      },
      {
        title: "Bank",
        summary: "Account vault — shared across characters, refreshed on demand.",
        items: [
          {
            label: "Search",
            detail:
              "Shared Market ⌕ field: item:, type:, pack:, title:, level:, is:compound|upgrade|craft|exchange, OR/|, negation. Sectioned suggestions; Enter keeps free text (staff) unless you arrow/hover a row; picking item: folds the last word (staff → item:staff); picking a concrete item replaces it. Matching items list above field ops while typing.",
            kind: "feature",
          },
          {
            label: "Browse",
            detail:
              "All (merged stacks), Packs (every vault board like al-data-explorer — no dropdown), Types, or Ready. Ready mirrors explorer insights: Combine / Craft tabs, Ready vs Almost (1-short / cascade), recipe cards with result ← inputs. Sort All/Types like explorer: Category (default), Quantity, Stack — then type, name, level. Four-corner fullscreen expand lifts Bank like Chat. Search dims non-matches on pack boards. Click an item for stock readonly tip.",
            kind: "feature",
          },
          {
            label: "Cache + refresh",
            detail:
              "Vault snapshot soft-hydrates from IndexedDB (ecu-bank-cache) for instant Bank + Market badges, then load_bank revalidates. Refresh shows an explorer-style icon grid of changes (Added / Removed / ±qty) with All·Gear·Quantity filters; gold and slots land in the subtitle.",
            kind: "feature",
          },
          {
            label: "Withdraw to bag",
            detail:
              "Click a bank stack (All / Packs) for the tip; right-click → Withdraw to bag runs bank_retrieve (smart_moves to bank then the pack’s floor when needed). Bag + Bank snapshot refresh after the pull.",
            kind: "feature",
          },
          {
            label: "Deposit from bag",
            detail:
              "Bag context menu Deposit to bank… and Market You → Deposit run bank_store (auto-picks stack/empty slot on the current vault map). Smart-moves to bank when the vault is not open.",
            kind: "feature",
          },
        ],
      },
      {
        title: "Observe",
        summary: "Stay on your character when they change servers.",
        items: [
          {
            label: "Follow across realms",
            detail:
              "While observing, if X.characters says they moved, Comm force-reconnects to their realm (secret + server address) — stock same-name observe only homes the camera. Toast names the destination (e.g. EU I).",
            kind: "feature",
          },
        ],
      },
    ],
    items: [
      {
        label: "Trade panel removed",
        detail:
          "Saved Trade layout/visibility migrates to Market. Window Control reopens Market.",
        kind: "improve",
      },
      {
        label: "Market bag / stand clicks",
        detail:
          "You-column bag and stand cells stopPropagation and focus the item (Shift+click still opens the tip). Stand no longer opens stock item info on primary click. Market/Bank shells opt into pointer-events like Command.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.11",
    title: "0.9.11",
    date: "2026-09-10",
    summary:
      "Command panel rewrite: snippet tree, resize-friendly editor, and CODE autocomplete from live G + official runner_functions.js.",
    highlights: [
      {
        label: "Command autocomplete",
        detail:
          "Ctrl+Space / type-to-complete. Function names scraped from /js/runner_functions.js; args use signatures + G catalogs (items, skills, monsters, npcs, maps, events). Object props for helpers like get_nearest_monster({ type: … }).",
        kind: "feature",
      },
      {
        label: "Snippet side tree",
        detail:
          "Folders, search, pin, last-run / Re-run, Update vs Save as, dirty · edited, confirm delete, ↑↓ / Enter / Ctrl+Enter. Stock Town snippet (use_skill('town')).",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Editor layout",
        detail:
          "CodeMirror fills the left pane with ResizeObserver sizing; Command is opt-in autosize with corner grips (~1080×560 default).",
        kind: "ui",
      },
      {
        label: "Run status",
        detail:
          "Sent to <name> · HH:MM:SS. {{name}}/{{map}}/… placeholders still expand on Run from observe context.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.9.10",
    title: "0.9.10",
    date: "2026-09-10",
    summary:
      "Fix Command (and other fill windows) staying click-through — editor, Run, and resize work again in play mode.",
    highlights: [
      {
        label: "Command shell hits",
        detail:
          "PositionedPanel no longer lets idle HUD pointer-events:none overwrite interactiveBody / COMMAND_PANEL_STYLE auto — CodeMirror and Run receive clicks again.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Fill-window shells",
        detail:
          "Mail, Layout toggles, and any panel that opts into hits keep pointer-events:auto after panelStyle merge.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.9",
    title: "0.9.9",
    date: "2026-09-10",
    summary:
      "Mail attachment hovers show full stock item names again (title prefixes and upgrade/compound suffixes).",
    highlights: [
      {
        label: "Mail item hovername",
        detail:
          "Titled gear in mail list/read/compose tips uses itemInstanceLabel — e.g. Gooped Pants +9 — instead of the bare item name.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Attachment labels",
        detail:
          "Read and compose panes show the same full label next to the icon; list icons no longer override the tip with take-status-only text.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.8",
    title: "0.9.8",
    date: "2026-09-09",
    summary:
      "Adventure.land renamed /comm → /hub; ECU matches /hub and takes over the new stock chat (account send-as-any-character, conversation list).",
    highlights: [
      {
        label: "/hub match",
        detail:
          "Userscript runs on https://adventure.land/hub (and mirrors). /comm matchers stay for old bookmarks.",
        kind: "improve",
      },
      {
        label: "Hub chat takeover",
        detail:
          "Stock #comm-chat is hidden. ECU Chat uses pull_chats / pull_chat / send_message — server rooms, private threads, From any account character (even offline), no observe required to send.",
        kind: "feature",
      },
      {
        label: "Conversation sidebar",
        detail:
          "Sidebar lists server + private chats; New whisper with To; Load older / More chats; 5s poll like stock.",
        kind: "feature",
      },
    ],
    features: [
      {
        title: "What changed on Hub",
        summary:
          "Stock shipped a full chat panel on the observer page. ECU absorbs that surface instead of competing with it.",
        items: [
          {
            label: "send_message API",
            detail:
              "Replaces observe o:command say for Hub chat. Pick From in the composer; server or whisper To.",
            kind: "feature",
          },
          {
            label: "Party still via observe",
            detail:
              "Party lines still need an observed character (socket party chat). Hub account APIs cover server + PM only.",
            kind: "improve",
          },
        ],
      },
    ],
    items: [
      {
        label: "CHAT / toggle_comm_chat",
        detail:
          "Stock CHAT button and toggle_comm_chat / comm_chat_new open the ECU Chat panel.",
        kind: "fix",
      },
      {
        label: "Chat panel polish",
        detail:
          "Narrow panels collapse conversations into a Chats drawer. Stock-scale pixel type (24px body / 20px meta), quieter polls, compact compose with From in the title (EU I · thmsn), FULL/MIN expand, unread counts, filters, and a Party channel.",
        kind: "improve",
      },
      {
        label: "Server picker menu",
        detail:
          "Stock Hub CSS sets overflow:auto on #bottom .serversui, which clipped the upward server list. ECU forces overflow:visible so the chooser menu shows again.",
        kind: "ui",
      },
      {
        label: "Server event chips",
        detail:
          "Goo Brawl and A/B Testing show again — stock sends `{ end }` without `.live`, which the chip filter used to skip. Server-dropdown badges also pick those up (and crabxx from ALData).",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.7",
    title: "0.9.7",
    date: "2026-09-09",
    summary:
      "Fix Command panel going dead after Run — hits and hover chrome work again; Run requires observe.",
    highlights: [
      {
        label: "Command panel clicks",
        detail:
          "Command shell takes pointer events again, and CodeMirror refreshes after Run so its measure layer cannot steal hits across the panel.",
        kind: "fix",
      },
      {
        label: "Run needs observe",
        detail:
          "Run / Ctrl+Enter refuse with a toast and status when you are not watching a character (same as Bag).",
        kind: "improve",
      },
    ],
    items: [],
  },
  {
    id: "0.9.6",
    title: "0.9.6",
    date: "2026-09-08",
    summary:
      "Stock-style keyboard shortcuts on /comm: I bag, C paperdoll, Enter chat, M mail.",
    highlights: [
      {
        label: "Keyboard shortcuts",
        detail:
          "I toggles Bag, C toggles the observed paperdoll, Enter opens/focuses Chat, M toggles Mail. Ignored while typing in inputs. Bag/paperdoll shortcuts toast “Observe a character first” when you are not watching anyone.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Esc leaves chat compose",
        detail:
          "After Enter focuses Chat, Esc blurs the message field (same as stock) instead of trapping you until you click away.",
        kind: "fix",
      },
      {
        label: "Why these keys",
        detail:
          "Matches in-game muscle memory (I / C / Enter). M is ECU-only for Mail. Travel (T) is not wired yet — needs a /comm travel flow first.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.9.5",
    title: "0.9.5",
    date: "2026-09-08",
    summary:
      "Anniversary kiss overlay on the featured player, plus a full Chat window on /comm with history, send, unread badge, and clearer text.",
    highlights: [
      {
        label: "Chat window",
        detail:
          "Open from the action bar. Live ambient and system chat stream in; Say / Party / Whisper send via o:command on the observed character.",
        kind: "feature",
      },
      {
        label: "Chat history + unread",
        detail:
          "Loads saved messages via pull_messages (scroll back for older pages). Closed Chat shows a red unread badge on the icon.",
        kind: "feature",
      },
      {
        label: "Anniversary kiss overlay",
        detail:
          "While S.anniversary is live, a gold 80px kiss-range ring and rising hearts mark the featured player. Toggle under Settings → Drawings.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Timestamps + readability",
        detail:
          "Each line shows a clock; larger brighter text; stock grey chat colors are ignored so messages stay readable.",
        kind: "improve",
      },
      {
        label: "Party and whisper echo",
        detail:
          "Observer sockets do not receive partym/pm — those sends get a local echo in the log.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.9.4",
    title: "0.9.4",
    date: "2026-09-08",
    summary:
      "Anniversary Server info chip shows next featured-player countdown (and live find-target details) from S.anniversary.",
    highlights: [
      {
        label: "Next anniversary round",
        detail:
          "When the season is active but idle, the chip shows next in Xm from S.anniversary.next (30-minute featured-player cadence).",
        kind: "feature",
      },
      {
        label: "Live featured player",
        detail:
          "During a round: live · name · time left, with map coordinates in the tooltip — matching stock anniversary status.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Season status shape",
        detail:
          "Anniversary `{ active, live, next, target, map, expires }` is no longer mistaken for a bare upcoming boss chip.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.3",
    title: "0.9.3",
    date: "2026-09-08",
    summary:
      "Server info shows the 10-year anniversary season with name, tip text, and a clickable guide — not a bare anniversary label.",
    highlights: [
      {
        label: "Anniversary chip",
        detail:
          "Seasonal S flags (anniversary, halloween, …) resolve through G.events — title, announcement blurb, event icon, and click opens the stock guide.",
        kind: "feature",
      },
      {
        label: "Event chip labels",
        detail:
          "Live/upcoming bosses and joinables use G.events / G.monsters names, map when live, and spawn countdowns when waiting.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Season vs event rows",
        detail:
          "Truthy seasonal flags stay separate from live/spawn event objects so empty second lines do not come back.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.2",
    title: "0.9.2",
    date: "2026-09-07",
    summary:
      "Tour bag step works with server update notes open, and patron blessings show correctly on Server info.",
    highlights: [
      {
        label: "Tour vs update notes",
        detail:
          "Adventure.land server update notes wait until the guided tour finishes — the Bag spotlight is clickable again instead of hitting the update backdrop.",
        kind: "fix",
      },
      {
        label: "Server blessing chip",
        detail:
          "Patron blessings (S.blessed_minutes / blessed_by) show as Blessed · name with remaining time, instead of empty event boxes.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Server event filter",
        detail:
          "Server info only lists live/upcoming event objects — seasonal flags and blessing scalars no longer become blank chips.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.1",
    title: "0.9.1",
    date: "2026-09-02",
    summary: "Party roster Buffs mode toggle works again on click-through HUD shells.",
    highlights: [
      {
        label: "Buffs mode button",
        detail:
          "The gold Buffs · Auto/Off chip on the party roster accepts clicks again — cycle All, Auto, Obs, Compact, Shared, and Off.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Roster hit target",
        detail:
          "ecu-roster-buffs joins ecu-chip on the panel pointer-events allowlist so the mode chip is not buried under a click-through shell.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.9.0",
    title: "0.9.0",
    date: "2026-08-30",
    summary:
      "Trade and bag workflows for merchants and non-merchants — split stacks, smarter list pricing, drag-and-drop fixes, and grep-friendly bot logs.",
    highlights: [
      {
        label: "Bag stack split",
        detail:
          "Middle-click a stackable bag item to split — modifier keys pick quick presets (half, quarter, …); plain middle-click opens a custom quantity dialog. Context menu Split… too.",
        kind: "feature",
      },
      {
        label: "Trade price dialog",
        detail:
          "List, reprice, wishlist, and buy-order prompts use an async ECU dialog — item icon, vendor floor chip, nearby listing chips, last price, and undercut suggestions instead of stock prompt().",
        kind: "feature",
      },
      {
        label: "Non-merchant trade row",
        detail:
          "Characters without a merchant stand can list on their personal trade1–4 row — drag bag → slot, bag menu List on Trade…, and reprice/delist work the same as on a stand.",
        kind: "feature",
      },
      {
        label: "Drag-and-drop",
        detail:
          "Bag → trade slot, bag → paperdoll equip, and bag internal swap highlight targets correctly. Trade slot drop glow sits on the icon, not the price label.",
        kind: "improve",
      },
      {
        label: "Vendor floor + tax",
        detail:
          "Default list price and Vendor chip account for sales tax — list price is high enough that net gold after tax is at least NPC vendor gold.",
        kind: "improve",
      },
      {
        label: "[ECU/comm] bot logs",
        detail:
          "Observer COMMAND scripts log a grep-friendly [ECU/comm] line at start and on trade success/failure — docker logs al-bots-bot-official-1 | rg ECU/comm.",
        kind: "improve",
      },
    ],
    features: [
      {
        title: "Trade & bag on /comm",
        summary:
          "Full trade and inventory editing for the character you are observing — merchants and regular players.",
        items: [
          {
            label: "Personal trade row",
            detail:
              "trade1–4 always visible in the Trade panel for your character; list/reprice/delist without opening a merchant stand.",
            kind: "feature",
            points: [
              "Auto-opens personal row before list commands when closed",
              "Stand slots (trade5+) unchanged for merchants",
            ],
          },
          {
            label: "Price dialog chips",
            detail:
              "Vendor (tax-adjusted), last listed, nearby listings, undercut −1, and manual entry.",
            kind: "feature",
          },
          {
            label: "Bag split",
            detail:
              "split() via o:command — middle-click or context menu; respects stack cap and observed-character guard.",
            kind: "feature",
          },
        ],
      },
    ],
    items: [
      {
        label: "Trade socket fix",
        detail:
          "CODE runner uses get_socket().emit for trade show/hide/list — fixes silent failure listing on non-merchant characters.",
        kind: "fix",
      },
      {
        label: "Stock on_drop guard",
        detail:
          "Strip native bag drop handlers on /comm so observed drag-and-drop does not crash when character.items is null.",
        kind: "fix",
      },
      {
        label: "Active drag slot cache",
        detail:
          "dragover highlights work when getData() is empty — slot number cached at dragstart.",
        kind: "fix",
      },
      {
        label: "Trade panel cell size",
        detail:
          "Fixed cell footprint so long price labels do not widen the slot grid.",
        kind: "ui",
      },
      {
        label: "Entity tax field",
        detail: "Observed character tax rate drives vendor-floor list price math.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.16",
    title: "0.8.0-alpha.16",
    date: "2026-08-30",
    summary:
      "Equip, trade, and sort inventory on the character you are observing — plus clearer item labels.",
    highlights: [
      {
        label: "Observer gear editing",
        detail:
          "Right-click bag items to Equip or Swap slots; right-click paperdoll gear to Unequip. Commands run on the watched character via o:command.",
        kind: "feature",
      },
      {
        label: "Trade window",
        detail:
          "Trade row and merchant stand controls live in a separate Trade panel — Yours/Inspected toggle, left-click to buy, drag listings to bag to delist.",
        kind: "feature",
      },
      {
        label: "Bag sort",
        detail:
          "Sort button on the bag chrome runs sequential swap()/imove on the watched character. Configure priority rules in Settings → Bag (AdiBags-style keys, empty-last).",
        kind: "feature",
      },
      {
        label: "Trade panel layout",
        detail:
          "Fixed-size Trade window with opaque background — default trade1–4 always shown (yours and inspected merchants); stand extras (trade5+) stay visible for your character after the stand closes (game hides them from sync until reopen); Compact slots / All slots toggles grid density; Open/Close stand is separate.",
        kind: "improve",
      },
      {
        label: "Trade UX",
        detail:
          "Buy/sell badges, compact gold prices, confirm dialogs, last-price memory, bag menu Sell to buy order… (B badge on matching bag items), Giveaway on trade…, Shift+drag giveaway, giveaways, auto-open when inspecting a merchant, and Updating… bag feedback while commands run.",
        kind: "improve",
      },
      {
        label: "Item hover labels",
        detail:
          "Bag slots and paperdoll gear show full item names on hover — title prefix (G.titles) and upgrade/compound level suffixes match stock item info.",
        kind: "improve",
      },
      {
        label: "Title-prefix borders",
        detail:
          "Titled items (Festive, Gooped, Lucky, etc.) show the colored outer border from item.p — same palette as market-tracker and data-explorer.",
        kind: "improve",
      },
      {
        label: "Free bag space",
        detail:
          "Send-to-nearby and trade menus show free inventory slots on the receiver when the game exposes esize.",
        kind: "improve",
      },
    ],
    items: [
      {
        label: "Bag equip menu",
        detail:
          "Context menu picks main/off hand, rings, earrings, etc. Server validates class and slot rules.",
        kind: "feature",
      },
      {
        label: "Paperdoll unequip",
        detail: "Right-click an equipped slot on your watched paperdoll to unequip (elixir excluded).",
        kind: "feature",
      },
      {
        label: "Inventory swap",
        detail:
          "Swap with… flyout on bag right-click — pick an occupied slot or enter any slot number. Drag bag slots or onto paperdoll to equip.",
        kind: "improve",
      },
      {
        label: "Trade slot listing",
        detail:
          "Bag menu List on Trade… and Sell to buy order…, drag bag → empty trade slot, drag listing → bag to delist, wishlist picker, fingerprint-aware reprice, left-click buy with confirm.",
        kind: "feature",
      },
      {
        label: "Watched character only",
        detail:
          "Gear and sort actions apply only when observing your own character — other players stay inspect-only.",
        kind: "fix",
      },
      {
        label: "Paperdoll click-through",
        detail:
          "Paperdoll and Trade panel shells pass clicks through empty padding — only headers, gear, and trade slots capture hits.",
        kind: "fix",
      },
      {
        label: "Sort script safety",
        detail:
          "One locked sequential script per batch, placeholder slots skipped, then refreshObservedInventory when finished.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.15",
    title: "0.8.0-alpha.15",
    date: "2026-08-29",
    summary:
      "Every dismissible panel closes from the same yellow window chrome × — paperdoll, buff/item tips, player frame, bag, and meters.",
    highlights: [
      {
        label: "Unified window chrome close",
        detail:
          "Hover a panel for the yellow arrange strip — × closes paperdoll, buff/item tips, player/target frames, bag, and meters the same way.",
        kind: "fix",
      },
      {
        label: "No duplicate inner ×",
        detail:
          "Paperdoll header and adopted buff/item tips no longer show a second close button inside the panel body.",
        kind: "ui",
      },
    ],
    items: [
      {
        label: "Content vs visibility close",
        detail:
          "Tips and paperdoll dismiss their content; inventory/threat/mail hide via panelVisible; player frame can be hidden and reopened.",
        kind: "fix",
      },
      {
        label: "Player / target frame closable",
        detail: "Character and target unit frames join the closable panel set.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.14",
    title: "0.8.0-alpha.14",
    date: "2026-08-29",
    summary:
      "Closed buff/item tips no longer leave an invisible click box — paperdoll × and bag slots work again after dismissing a tip.",
    highlights: [
      {
        label: "Ghost click box gone",
        detail:
          "Empty buff/item hosts hide and pass clicks through. Idle tip panels collapse to zero size instead of keeping a saved frame box.",
        kind: "fix",
      },
      {
        label: "Paperdoll × / bag",
        detail:
          "Paperdoll sits above tip stack; tip shells stay click-through until content is actually open.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Empty dialog hosts",
        detail:
          "#ecu-buff-dialog / #ecu-item-dialog use display:none and pointer-events:none when empty; only adopted :not(:empty) hosts accept clicks.",
        kind: "fix",
      },
      {
        label: "Tip panel hit targets",
        detail:
          "buffInfo/itemInfo body frames are pointer-events:none; data-ecu-info-open=\"1\" re-enables the open tip shell.",
        kind: "fix",
      },
      {
        label: "Force tip autoSize",
        detail:
          "Saved fixed buff/item frame sizes no longer leave a leftover invisible box after close.",
        kind: "fix",
      },
      {
        label: "Paperdoll z-index",
        detail: "Paperdoll frame raised to z 56 so × and gear stay above tip raise stack.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.13",
    title: "0.8.0-alpha.13",
    date: "2026-08-29",
    summary:
      "Ghost Buff info strip no longer parks above bag/paperdoll or blocks closing them — tips stay tips, not unlocked windows.",
    highlights: [
      {
        label: "Ghost buff chrome",
        detail:
          "Unlocked Buff/Item info no longer leave a floating arrange strip when empty. Hold Alt to move tips; empty/close-only hosts count as closed.",
        kind: "fix",
      },
      {
        label: "Paperdoll / bag clicks",
        detail:
          "Buff/item tips no longer raise above paperdoll or inventory, and tip shells stay click-through outside the tip content.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Stricter info hasContent",
        detail:
          "Close-button-only / whitespace hosts are treated as closed and scrubbed so open-state cannot stick.",
        kind: "fix",
      },
      {
        label: "Tip panels Alt-only arrange",
        detail:
          "buffInfo/itemInfo play-arrange only while Alt is held — no persistent unlocked chrome strip.",
        kind: "fix",
      },
      {
        label: "Tips do not raise",
        detail:
          "Buff/item panels skip click-to-front so they cannot jump above paperdoll × or bag slots.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.12",
    title: "0.8.0-alpha.12",
    date: "2026-08-29",
    summary:
      "HUD panels pass clicks through empty box area — player frame, buff strips, and boss bar no longer block map character clicks.",
    highlights: [
      {
        label: "Player frame click-through",
        detail:
          "Only the HP bar, inspect, and buff icons capture clicks — not the whole min-width frame box over the map.",
        kind: "fix",
      },
      {
        label: "Panel shell pass-through",
        detail:
          "Idle HUD panel shells use pointer-events: none; fill windows (Mail, Command, …) still capture normally.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Unit frame hit targets",
        detail:
          "ObservedUnit / vitals row / EffectsRow / shared party buffs — container none, controls auto.",
        kind: "fix",
      },
      {
        label: "Boss bar stack",
        detail: "Stack container passes clicks; each boss row stays clickable.",
        kind: "fix",
      },
      {
        label: "panelStyle shells",
        detail: "Default panelStyle pointer-events: none; party chips and fill-panel bodies stay interactive.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.11",
    title: "0.8.0-alpha.11",
    date: "2026-08-28",
    summary:
      "Mainframe back on the action bar (/mainframe, like stock comm) and bottom chrome no longer blocks update notes, buff info, or other /comm UI at the screen edge.",
    highlights: [
      {
        label: "Mainframe button",
        detail:
          "Terminal icon beside Docs opens /mainframe (same as the stock MAINFRAME button beside TOGGLE). Not the old cyberland render_mainframe map quirk.",
        kind: "feature",
      },
      {
        label: "Bottom chrome click-through",
        detail:
          "Character strip and action bar no longer steal clicks from update notes, buff info, and other /comm UI that overlaps the bottom edge.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Mainframe on action bar",
        detail:
          "Navigates to /mainframe like stock comm.html (<a href=\"/mainframe\">MAINFRAME</a> beside TOGGLE).",
        kind: "feature",
      },
      {
        label: "Chrome z-index + pointer-events",
        detail:
          "#bottom chrome drops to z-index 201 (below #comm-ui 220). Only buttons/chips/server menu are hittable — empty flex gutters pass clicks through.",
        kind: "fix",
      },
      {
        label: "Modals portaled to body",
        detail:
          "Setup wizard, What's New, and server update notes render outside the #comm-ui stacking context so footers stay above the strip.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.10",
    title: "0.8.0-alpha.10",
    date: "2026-08-26",
    summary:
      "Adventure.land deploy notes on /comm, a Docs button beside Bag and Mail, and click-to-front that no longer bounces back.",
    highlights: [
      {
        label: "Server update notes",
        detail:
          "See Adventure.land's own deploy notes on /comm (welcome and history), separate from the ECU changelog. Settings → Comm UI → Server update notes. Opens once per unseen deploy.",
        kind: "feature",
      },
      {
        label: "Docs on the action bar",
        detail:
          "Docs icon next to Bag, Mail, and Command opens the same menu as adventure.land/docs: Game Guide, CODE Docs, and Other Systems.",
        kind: "feature",
      },
      {
        label: "Window focus sticks",
        detail:
          "Clicking Mail no longer flashes in front then loses to Encounter Details. Bring-to-front survives the resize/snap commits that used to clear it.",
        kind: "fix",
      },
      {
        label: "Locked title chrome",
        detail:
          "Hovering a locked window shows the dark title chip again, not bare text without the arrange strip.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Server update notes",
        detail:
          "Pulls page globals and /update-notes, hooks add_update_notes / show_update_notes, groups by deploy day with soft kind tags, and inlines GameIcon chips when names match live G data.",
        kind: "feature",
      },
      {
        label: "Docs button",
        detail:
          "Calls stock render_guide / render_code_docs / render_others when the client kit is present. Otherwise opens /docs in a new tab.",
        kind: "feature",
      },
      {
        label: "Click-to-front raise",
        detail:
          "HUD and meter windows share one raise path. Stack z on the panel style is kept after panelStyle merge, so idle z 20/40 no longer wipes bring-to-front.",
        kind: "fix",
      },
      {
        label: "Raise z survives layout commits",
        detail:
          "Edge-group resize and scale used to drop ephemeral HUD raise z from the window graph, so Mail fell back to idle z a beat after you clicked it.",
        kind: "fix",
      },
      {
        label: "Locked hover title",
        detail:
          "Locked panels reuse the arrange-title chip look from the unlocked drag grip when chrome opens on hover.",
        kind: "ui",
      },
      {
        label: "Hide meters mid-tour",
        detail:
          "Hide meters during a spotlight tour dismisses the tour, then hides. The click is no longer ignored.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.9",
    title: "0.8.0-alpha.9",
    date: "2026-08-20",
    summary:
      "Kills and paperdoll arrange chrome — hide × and Alt-drag work again on framed HUD windows.",
    highlights: [
      {
        label: "Kills window chrome",
        detail:
          "Autosize is on by default and the shell keeps overflow visible, so hover/Alt shows the drag strip and hide × instead of a bare blue outline.",
        kind: "fix",
      },
      {
        label: "Paperdoll Alt-drag",
        detail:
          "Hold Alt and drag the green title bar (or the arrange strip) to move the paperdoll. Overflow no longer eats the move chrome.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Arrange chrome unclip",
        detail:
          "PositionedPanel always clears shell overflow while the arrange strip or layout-edit header is active, so above-frame drag / lock / × are not clipped by saved frameW/H.",
        kind: "fix",
      },
      {
        label: "In-panel drag handles",
        detail:
          "Title bars marked data-comm-drag-handle (paperdoll header, Kills title) start an Alt-arrange drag without needing the thin strip above the frame.",
        kind: "improve",
      },
      {
        label: "Kills autosize default",
        detail:
          "Catalog default-on plus desktop layout seeds autoSize: true so the short fixed kill box no longer traps chrome.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.8",
    title: "0.8.0-alpha.8",
    date: "2026-08-20",
    summary:
      "Command gets real window chrome and a wider CODE editor, and player-frame aggro no longer opens scrollbars.",
    highlights: [
      {
        label: "Command window chrome",
        detail:
          "Hover Command for the drag strip, lock, and hide × — same arrange chrome as Mail. Autosize is on by default so the panel hugs the editor and snippet list.",
        kind: "fix",
      },
      {
        label: "Wider CODE editor",
        detail:
          "Fixed 320px-tall CodeMirror pane in a 720px Command window. No more mid-editor scrollbar from height:auto.",
        kind: "improve",
      },
      {
        label: "Player frame scrollbars",
        detail:
          "Aggro count badge stays inside the unit box, so the red target indicator no longer opens horizontal and vertical scrollbars.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Command arrange chrome",
        detail:
          "Saved frames used to clip the above-frame drag strip. Autosize clears those frames; with autosize off the body scrolls inside the frame so Alt outline matches the box.",
        kind: "fix",
      },
      {
        label: "Command autosize default",
        detail:
          "Catalog default-on, layout defaults seed autoSize: true, and a one-shot migration flips old 560×300 shells (including autosize-off) onto the wider 720 default. Window Control can still turn autosize off.",
        kind: "improve",
      },
      {
        label: "CodeMirror sizing",
        detail:
          "Stock-style setSize(100%, 320) — fixed height fills the typing area edge to edge. Panel max width is 720px.",
        kind: "fix",
      },
      {
        label: "Unit-frame overflow",
        detail:
          "Player/target frames keep overflow:visible for the buff overlay. Hug-frame scroll wrappers skip panels that opt into overflow:visible, so AggroSpark and effects do not create scrollbars.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.7",
    title: "0.8.0-alpha.7",
    date: "2026-08-19",
    summary:
      "Per-ability visibility toggles, searchable badge picker, monster icons in settings, and a disconnect overlay that no longer flashes on observer switch.",
    highlights: [
      {
        label: "Ability visibility toggles",
        detail:
          "Settings → Ability Timeline now has a per-ability table: toggle each skill on/off for the rail and Big Icon independently. Skill icons shown inline.",
        kind: "feature",
      },
      {
        label: "Min cooldown filter",
        detail:
          "New minCooldownMs setting filters short cooldowns from the rail — keeps the timeline readable when mobs spam sub-second abilities.",
        kind: "feature",
      },
      {
        label: "Disconnect overlay grace period",
        detail:
          "The DISCONNECTED banner now waits 2 seconds before appearing. Switching observers briefly drops the socket — the overlay no longer flashes on every hop. Explicit server kicks (limits, blocked) still show immediately.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Per-ability visibility",
        detail:
          "Searchable table in Ability Timeline settings. Each row shows the skill icon, name, and separate rail / BigIcon checkboxes. Persisted per-layout.",
        kind: "feature",
      },
      {
        label: "Min cooldown filter",
        detail:
          "minCooldownMs applies only to the rail; BigIcon and Highlight frames are unaffected so important imminent CDs still show.",
        kind: "improve",
      },
      {
        label: "Preview caster picker",
        detail:
          "The Ability Timeline preview caster selection is now a searchable badge picker scanning G.monsters directly, replacing the old checkbox grid.",
        kind: "ui",
      },
      {
        label: "Timeline scale fix",
        detail:
          "Fixed ability timeline scale mismatch and short-CD skipping that caused icons to land at wrong positions.",
        kind: "fix",
      },
      {
        label: "Disconnect overlay grace",
        detail:
          "Socket loss starts a 2s timer; reconnecting within that window (observer switch) cancels it. Server-sent reasons bypass the timer.",
        kind: "fix",
      },
      {
        label: "Monster icons in ability lists",
        detail:
          "Both Ability Timeline visibility and Drawings ability appearance tables now show caster monster icons (40px) with name on hover.",
        kind: "ui",
      },
      {
        label: "Ability name + key",
        detail:
          "Ability rows in both settings panes now show the display name and the raw ability key, consistent across Drawings and Ability Timeline.",
        kind: "ui",
      },
      {
        label: "Stock disconnect button hidden",
        detail:
          "The game's stock disconnect button is now fully hidden — ECU's own overlay handles disconnect display after the grace period.",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.6",
    title: "0.8.0-alpha.6",
    date: "2026-08-19",
    summary:
      "Entity Inspect JSON, a full-screen /comm disconnect banner with the server reason, plus Ability Timeline hover-tip and mail Take fixes.",
    highlights: [
      {
        label: "Disconnected banner",
        detail:
          "Losing the /comm socket covers the HUD with a pulsing DISCONNECTED overlay — same idea as the in-game client. Shows the server reason when there is one. Click anywhere to reload.",
        kind: "fix",
      },
      {
        label: "Entity Inspect",
        detail:
          "Click `{}` on a unit frame, paperdoll, party chip, or aggro mob to open the stock show_json modal for that entity — same as in-game INSPECT.",
        kind: "feature",
      },
      {
        label: "Ability Timeline hover tip",
        detail:
          "Skill cooldown tooltips dismiss when the caster leaves or the timeline panel unmounts — no more stuck Healing tips after the mob is gone.",
        kind: "fix",
      },
      {
        label: "Mail Take",
        detail:
          "Take from the inbox no longer throws SyntaxError in the character log — observer commands wrap correctly for early exit.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Disconnected banner",
        detail:
          "Chrome CSS had been hiding the stock DISCONNECTED gamebutton under the character strip. Overlay sits above meters; tab title reads Disconnected. Known codes (limits, limitdc, blocked) get a readable line; other server messages show as sent.",
        kind: "fix",
      },
      {
        label: "Inspect JSON",
        detail:
          "Uses stock ui_inspect / show_json on /comm — character and monster headers, docs links, and the full soft-synced entity object.",
        kind: "feature",
      },
      {
        label: "Ability Timeline hover tip",
        detail:
          "Hover tips lived on document.body; unmounting the rail while the cursor was still over an icon never fired mouseleave. The panel now clears an open tip when casters vanish.",
        kind: "fix",
      },
      {
        label: "Observer command scripts",
        detail:
          "Mail take, send, and send-item CODE snippets are wrapped in an async function so inventory/gold guards can `return` safely under stock code_eval (fixes Illegal return statement on Take).",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.5",
    title: "0.8.0-alpha.5",
    date: "2026-08-18",
    summary:
      "Instance HUD, Ability Timeline, and a layoutable minimap — plus a searchable Settings hub, Drawings overlays on the /comm map, and nearby send.",
    highlights: [
      {
        label: "Settings hub",
        detail:
          "Movable Settings window with search. Panes: Comm UI, Ability Timeline, Drawings, and Comm HUD. Intro tour and changelog live under Comm UI.",
        kind: "feature",
      },
      {
        label: "Drawings overlays",
        detail:
          "Settings → Drawings toggles rings, labels, entity lines, and debug map helpers. Per-ability color and show-name overrides with skill icons.",
        kind: "feature",
      },
      {
        label: "Instance HUD",
        detail:
          "One Instance panel covers crypt, spider, tomb, and winter. A separate Instance run chip tracks bosses/phases cleared and last luckm.",
        kind: "feature",
      },
      {
        label: "Ability Timeline",
        detail:
          "Icon rail for visible casters’ cooldowns. Vertical or horizontal, with optional Big Icon and highlight name frames.",
        kind: "feature",
      },
      {
        label: "Minimap",
        detail:
          "Movable map: pan, zoom, click-to-target. Background cycles solid → faint → clear. Camera refits on map change, not every step.",
        kind: "feature",
      },
      {
        label: "Mail window chrome",
        detail:
          "Hover Mail for the drag strip and hide ×, same as other HUD windows. The inbox no longer clips that bar.",
        kind: "fix",
      },
    ],
    features: [
      {
        title: "Instance cards",
        summary:
          "Saved Crypt layouts migrate to Instance + Instance run. Off those maps the shells stay unmounted so they do not paint on desert.",
        items: [
          {
            label: "Glance",
            detail:
              "Idle cards show name, Aggroed / We see / Died / Cleared, and yellow/red borders. Hover shows mtype, luckm, focus, and death time.",
            points: [
              "Level is top-right; adds also show Died ×N there, including while the pack is in vision",
              "Winter/phase cards: Cleared · 3m ago when we saw the kill",
              "Dead or cleared cards out of vision dim; the panel frame stays fully opaque",
            ],
          },
          {
            label: "Per-map layout",
            detail:
              "Crypt bosses + bats; spider queens with a blocked-passage hint; tomb compass protectors; winter ordered phases (Up next / Final / Cleared).",
          },
        ],
      },
      {
        title: "Ability Timeline",
        summary:
          "Bottom-bar Settings → Ability Timeline. Dummy preview ticks on its own so the form does not hitch every 100ms.",
        items: [
          {
            label: "Icon rail",
            detail:
              "Abilities travel a window (default 10s). Flip vertical/horizontal; a mid-size user resize is not swapped away.",
            points: [
              "All visible casters, or only the current / observe target",
              "Hover an icon for caster, remaining CD, and the skill explanation",
              "Optional Big Icon and highlight frames when a CD is imminent",
              "Default rail tint is clear; ticks and ready-at-NOW stay on",
            ],
          },
        ],
      },
      {
        title: "Drawings & overlays",
        summary:
          "Settings → Drawings. Rings and lines paint on the /comm map; overlay preview has a world stage so you can see them without the live client.",
        items: [
          {
            label: "Rings & labels",
            detail:
              "Imminent ability rings, optional ghost/aura/attack-range rings, at-risk highlights, and global or per-skill name labels.",
            points: [
              "Ability appearance: pick a color and whether to show the name for each skill",
              "Color picker shows the live resolved color, not a blank auto placeholder",
            ],
          },
          {
            label: "Entity lines",
            detail:
              "Optional monster aggro, move destination, and player attack lines. Focus boss only limits lines to the focused entity.",
            points: [
              "Aggro lines are off by default — turn on Monster aggro → target when you want them",
            ],
          },
          {
            label: "Map quirks",
            detail:
              "Clickable signs, shrines, and levers on the live game map. Hover shows a Comm tooltip; click opens a Comm notice because /comm has no game log.",
            points: [
              "Hover a sign for a Comm tooltip; click to read it in a Comm card. Click the dim backdrop to close.",
              "Optional hover outline in Settings → Drawings → Debug — it only draws the quirk under the cursor",
            ],
          },
        ],
      },
      {
        title: "Minimap",
        summary:
          "Always-on chrome like party/chips. ◎ recenters and zoom-fits drawable entities.",
        items: [
          {
            label: "Camera",
            detail:
              "Fits on load and map/`in` change. Walking does not drag the camera; pan and wheel zoom still work.",
          },
          {
            label: "Background",
            detail:
              "Click the mode chip: Solid (grid), Faint, or Clear (no fill, no grid).",
          },
        ],
      },
    ],
    items: [
      {
        label: "Settings",
        detail:
          "Settings button on the bottom-right strip opens a movable, searchable hub: Comm UI, Ability Timeline, Drawings, and Comm HUD.",
        kind: "feature",
      },
      {
        label: "Nearby send",
        detail:
          "Bag right-click can send_item to a nearby player in range (trade), not only mail.",
        kind: "feature",
      },
      {
        label: "Buff / Item info size",
        detail:
          "Buff info and Item info auto-resize to content by default, same as the party roster. Corner-resize pins a size.",
        kind: "improve",
      },
      {
        label: "Boss HP marks",
        detail:
          "Boss bars show G.monsters spawn HP thresholds (e.g. pumpkin/jr waves) as marks on the bar.",
        kind: "feature",
      },
      {
        label: "Empty combat shells",
        detail:
          "Enemies, boss bar, threat, and the ability-timeline family unmount when there is nothing to show — no empty opaque boxes in town.",
        kind: "improve",
      },
      {
        label: "Window Control Auto-resize",
        detail:
          "Auto-resize is available on more HUD windows (enemies, boss bar, threat, kills, unit frames, events). Party / buff / item still default on.",
        kind: "improve",
      },
      {
        label: "Party auto-resize cap",
        detail:
          "Auto-resize on the party roster stops at three chip columns and wraps extra members down, instead of growing across the screen.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.4",
    title: "0.8.0-alpha.4",
    date: "2026-08-17",
    summary:
      "Mail UI lands on /comm, with observe/meter/crypt fixes and Time Line bars that respect known durations.",
    highlights: [
      {
        label: "Mail UI",
        detail:
          "Full account inbox on the bottom bar — read, search, compose, send and take while observing.",
        kind: "feature",
      },
      {
        label: "Observe-friendly meters",
        detail:
          "Current sticks across party observe hops; Overall stays live while fighting.",
        kind: "fix",
      },
      {
        label: "Party auto-resize",
        detail:
          "The party roster hugs its chips by default. Window Control → Auto-resize turns that on for other HUD panels; a corner-resize turns it off.",
        kind: "improve",
      },
    ],
    features: [
      {
        title: "Mail",
        summary:
          "Layoutable inbox while observing — unlock or Alt-drag to place; click Mail to raise it above meters.",
        items: [
          {
            label: "Inbox",
            detail:
              "Newest first, two-line rows with a when column and item icon. Load older when you need history.",
            points: [
              "Today: fixed-width 24h clock; older: short locale date + relative age",
              "Activity / Character / Inbox / Status cards stay compact so the read pane has room",
              "Off-screen rows use content-visibility for smoother long lists",
            ],
          },
          {
            label: "Send & Take",
            detail:
              "With a character observed, Send and Take run on that character — gold, bag space, and attach checks included.",
            points: [
              "Right-click bag → Send mail / queue attach, Send item to nearby, or Item info",
              "Nearby send uses send_item (trade), not mail — pick one recipient in range",
              "Shift+right-click keeps the stock menu when available",
              "STATUS and the character log show how the send or take went",
            ],
          },
          {
            label: "Compose & batch",
            detail:
              "Queue several bag items into one send — one mail per attach, each with its own To.",
            points: [
              "To chips: round-robin, Distribute across To, or pick per item",
              "Plain mail still copies every To; {item} in subject/body; empty subject → item name",
              "Reply, Forward, sticky last To, and a draft that survives closing Mail",
            ],
          },
          {
            label: "Stacks",
            detail:
              "Near-duplicates collapse so spam and repeats do not bury the inbox.",
            points: [
              "Same parties + subject/body, or the same attached item",
              "Expand the row or ×N chip; “N new” jumps to the first unread",
              "Toggle Stack for a flat list; taken copies stay dim with a Taken pill",
            ],
          },
          {
            label: "Search & filters",
            detail:
              "Gmail-style operators plus a guided options panel for common filters.",
            points: [
              "from:/to:/subject:/item:, has:attachment, is:unread|read|taken|untaken",
              "after:/before:, newer_than:/older_than:, quotes, and -exclusions",
              "Select all picks every row in the current filter for batch delete",
            ],
          },
          {
            label: "Cache & unread",
            detail:
              "IndexedDB per account restores instantly; unread follows the game badge plus newly arrived mail.",
            points: [
              "Soft-merge newest page on open; older pages warm while Mail is open",
              "Badge shows 100+ when the server caps at 100 — click to jump to newest unread",
              "Banner (or toast if Mail is closed) announces new mail",
            ],
          },
          {
            label: "Delete",
            detail:
              "Small batches get Undo; large cleanups show paced progress with an ETA.",
            points: [
              "Status card: Deleted + Undo with a live countdown (U still works)",
              "Large jobs: e.g. Deleting 12 / 200 · ~2m left",
            ],
          },
        ],
      },
    ],
    items: [
      {
        label: "Crypt battle reset",
        detail:
          "After a crypt battle reset, bosses seen alive again show Alive (not stuck on Died). Cards only dim when dead and out of vision; HUD panels remount cleanly so leave/re-enter does not leave a faded shell.",
        kind: "fix",
      },
      {
        label: "Time Line predicted ends",
        detail:
          "Buff/debuff and cooldown bars use known remaining duration (and skill CD length) so they draw past the yellow “now” line instead of lag-growing into it. Follow still pins the playhead to the right edge.",
        kind: "fix",
      },
      {
        label: "Window chrome",
        detail:
          "Closable HUD windows (Mail, Threat, Command, …) put hide × on the hover arrange strip with lock and Window Control — same pattern as meters.",
        kind: "ui",
      },
    ],
  },
  {
    id: "0.8.0-alpha.3",
    title: "0.8.0-alpha.3",
    date: "2026-08-16",
    summary:
      "Paperdoll luck and gold, Time Line cooldowns that match the game, and skills that never sent an attack packet — including party buffs and short self-buffs.",
    highlights: [
      {
        label: "Luck and gold on inspect",
        detail:
          "Paperdoll shows luck and gold. When /comm does not get those from the server, luck and gold-find are estimated from gear (wallet gold cannot be guessed). Compare mode uses matching units.",
        kind: "feature",
      },
      {
        label: "Time Line cooldowns",
        detail:
          "Cast bars follow each skill's real cooldown, including attack speed for auto-attack and shared skills like 3shot. Attack speed is stored when the cast happens, so reviewing an older fight no longer paints yesterday's casts with today's speed.",
        kind: "improve",
      },
      {
        label: "Time Line skills",
        detail:
          "Skills the game announces with ui / eval instead of an attack packet now show on the Time Line — stomp, scare, mluck, energize, Temporal Surge, and the rest of that set. Cleave still uses the attack packet; the extra ui ping is not a second cast (either packet order).",
        kind: "feature",
      },
      {
        label: "Buffs and self skills on Time Line",
        detail:
          "Warcry and darkblessing show as casts from the caster (from the buff's caster field), even though the game's ui packet has no name. Hardshell, charge, and blink show from when the buff appears. Short buffs like blink are sampled often enough to usually catch them. Combat debuffs and skills that already send a named ui (mluck, energize, …) are not double-counted or mis-attributed.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Group stretch alignment",
        detail:
          "Stretch ↕ on a grouped meter shares height without shifting anchors — unstretch shrinks back in place. Corner resize still keeps tops flush while dragging.",
        kind: "fix",
      },
      {
        label: "Threat scope",
        detail:
          "Threat meter can show Party (watched character's in-game party) or Visible (everyone with aggro on screen). Default stays Visible.",
        kind: "feature",
      },
      {
        label: "Meter bar height",
        detail:
          "Bar rows follow Options → Bar height (and Window scale). Chrome-on-hover no longer reflows the list when you hover Stretch ↕, so side-by-side meters keep row alignment.",
        kind: "fix",
      },
      {
        label: "Paperdoll vitals",
        detail:
          "Green XP bar under MP, red HP, and a tighter stats block with luck and gold.",
        kind: "ui",
      },
      {
        label: "Threat ghosts",
        detail:
          "Aggro and threat no longer count vanished or already-dead monsters.",
        kind: "fix",
      },
      {
        label: "Meter window size",
        detail:
          "Meter windows keep their box when Inspector target lists are long — the list scrolls instead of stretching the window.",
        kind: "fix",
      },
      {
        label: "Pack names in tooltips",
        detail:
          "Ctrl-expand on meter targets groups identical pack members (Spark Bot ×40) so the tip stays readable.",
        kind: "improve",
      },
      {
        label: "Intro combat meters",
        detail:
          "The intro tour highlights all combat meters together, not only the HPS window.",
        kind: "fix",
      },
      {
        label: "Reopen menu keys",
        detail:
          "Closing several meters with the same title (e.g. two DPS) no longer trips React duplicate-key warnings in the Window Control reopen list.",
        kind: "fix",
      },
      {
        label: "Crypt panel opacity",
        detail:
          "Crypt progress stays solid (does not follow the meter out-of-combat idle fade). The panel frame fills with an opaque background so the map no longer shows through after meters wake.",
        kind: "fix",
      },
      {
        label: "Crypt bat click",
        detail:
          "Clicking Vampireling or Bat in Crypt progress targets an aggroed one of that type (preferring the one on you) instead of the lowest-id bat in vision.",
        kind: "fix",
      },
      {
        label: "Closed meters stay closed",
        detail:
          "Closing default DPS/HPS no longer resurrects them when /comm reloads — normalize respects the closed reopen list.",
        kind: "fix",
      },
      {
        label: "Layout guide stuck on",
        detail:
          "Releasing Alt while dragging a panel no longer leaves the alignment grid stuck on (Windows often drops pointerup when Alt opens the menu bar). The drag finishes on Alt-up.",
        kind: "fix",
      },
      {
        label: "Meter rank column",
        detail:
          "Ranks 10+ keep the same name alignment as 1–9 (rank column no longer clips double-digit numbers).",
        kind: "fix",
      },
    ],
  },
  {
    id: "0.8.0-alpha.2",
    title: "0.8.0-alpha.2",
    date: "2026-08-14",
    summary:
      "Browse Changelog anytime, clearer arrange outlines, and Coop share numbers that match the game again.",
    highlights: [
      {
        label: "Changelog browser",
        detail:
          "Open Changelog anytime from the bottom bar. Browse versions one at a time — the window stays on screen.",
        kind: "ui",
      },
      {
        label: "Arrange outline",
        detail:
          "When unlocked, the blue outline wraps the whole window (including Command buttons and Kills).",
        kind: "fix",
      },
      {
        label: "Coop contribution %",
        detail:
          "Coop V2 contribution % matches the game again; Coop V1 is still the simple share.",
        kind: "fix",
      },
    ],
    items: [
      {
        label: "Empty damage meters",
        detail:
          "Empty damage meters stay on screen while unlocked. Lock them and they hide until they have data.",
        kind: "improve",
      },
      {
        label: "Window names while arranging",
        detail:
          "Hold Alt or unlock a window and its name appears — the same labels as in Layout.",
        kind: "ui",
      },
      {
        label: "Meter tour focus",
        detail:
          "The combat-meters tour highlights the meter you just added, not every meter at once.",
        kind: "fix",
      },
      {
        label: "Keep windows on screen",
        detail:
          "Dragging and snapping keep windows inside the screen. Layouts saved off-screen snap back when you load.",
        kind: "fix",
      },
      {
        label: "Menus near the bottom",
        detail:
          "Toolbar menus open below the buttons. Near the bottom of the screen they flip above so they stay visible.",
        kind: "fix",
      },
      {
        label: "Startup crash fix",
        detail:
          "Fixes a rare crash if Comm UI loaded before the page finished opening.",
        kind: "fix",
      },
      {
        label: "Move locked windows",
        detail:
          "Hold Alt to move locked windows that are already on screen. Closed or empty-hidden windows stay hidden — use Layout to place those. DPS and HPS start locked.",
        kind: "improve",
      },
      {
        label: "Tour and Layout fixes",
        detail:
          "Aggro lines are easier to click, the paperdoll tour only runs on players, Layout Done works reliably, and Intro replays when you ask.",
        kind: "fix",
      },
      {
        label: "Fear and aggro",
        detail:
          "Fear badges follow the server's fear levels. Aggro count only includes enemies targeting that character.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.8.0-alpha.1",
    title: "0.8.0-alpha.1",
    date: "2026-08-13",
    summary:
      "New meter windows, snap groups for HUD and meters, and clearer fights.",
    highlights: [
      {
        label: "Damage meter windows",
        detail:
          "Scrollable bars, pin yourself on the list, Time Line, and a detailed Inspector.",
        kind: "feature",
      },
      {
        label: "Snap windows together",
        detail:
          "Snap HUD and meters at the edges. Resize a joined group together, with green guides while arranging.",
        kind: "feature",
      },
    ],
    items: [
      {
        label: "Clearer fight segments",
        detail:
          "Current and past fights are easier to follow in meters, bookmarks, and the status bar.",
        kind: "improve",
      },
    ],
  },
  {
    id: "0.7.1-windows",
    title: "0.7.1",
    date: "2026-08-13",
    summary:
      "Unified windows — same lock model for HUD and meters, plus Window Control.",
    items: [
      {
        label: "Lock any panel",
        detail:
          "HUD and meters share the same lock — unlock to drag; hold Alt to nudge while locked.",
        kind: "feature",
      },
      {
        label: "Window Control",
        detail:
          "Menu on each panel: lock, ungroup, close, and reopen closed windows.",
        kind: "feature",
      },
    ],
  },
  {
    id: "0.7.0",
    title: "0.7.0",
    date: "2026-07-01",
    summary:
      "First Comm UI ship — movable panels, combat HUD, meters, and commands.",
    items: FEATURE_OVERVIEW,
  },
];

export function latestChangelogId(): string {
  return CHANGELOG[0] ? CHANGELOG[0].id : "";
}

/**
 * Entries newer than `seenId` (CHANGELOG is newest-first).
 * Unknown / missing seen → only the latest entry (avoid dumping full history).
 */
export function unseenChangelogEntries(
  seenId: string | null | undefined,
): ChangelogEntry[] {
  if (!CHANGELOG.length) return [];
  if (!seenId) return [CHANGELOG[0]];
  const idx = CHANGELOG.findIndex((entry) => entry.id === seenId);
  if (idx < 0) return [CHANGELOG[0]];
  if (idx === 0) return [];
  return CHANGELOG.slice(0, idx);
}

export function hasUnseenChangelog(seenId: string | null | undefined): boolean {
  return unseenChangelogEntries(seenId).length > 0;
}

/** True when `entryId` is newer than the last dismissed changelog id. */
export function isChangelogEntryUnseen(
  entryId: string,
  seenId: string | null | undefined,
): boolean {
  if (!CHANGELOG.length) return false;
  if (!seenId) return entryId === CHANGELOG[0].id;
  const seenIdx = CHANGELOG.findIndex((entry) => entry.id === seenId);
  if (seenIdx < 0) return entryId === CHANGELOG[0].id;
  const entryIdx = CHANGELOG.findIndex((entry) => entry.id === entryId);
  if (entryIdx < 0) return false;
  return entryIdx < seenIdx;
}

export function changelogKindLabel(kind: ChangelogKind): string {
  switch (kind) {
    case "feature":
      return "Feature";
    case "fix":
      return "Fix";
    case "improve":
      return "Improve";
    case "ui":
      return "UI";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}
