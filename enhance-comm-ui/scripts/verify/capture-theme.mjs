/**
 * Shots of a theme in the overlay, on the stock client: HUD, character strip, settings, and a
 * crowded fight. Needs `npm run dev` (or scripts/dev-server.mjs) on :3927.
 *   node scripts/verify/capture-theme.mjs [theme] [outDir] [font]
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const theme = process.argv[2] || "cow-retro";
const outDir = process.argv[3] || join(here, "shots", "theme");
const themeFont = process.argv[4] || "";
const FRAME = "http://127.0.0.1:3927/overlay/frame?embed=1&view=desktop&engine_mode=canvas";
mkdirSync(outDir, { recursive: true });

/** A party, a stranger and a pile of mobs; the client drops them again after a while. */
function seedEntities() {
  const me = window.observing;
  // it also drops what is not on the map it shows
  const here = { map: window.current_map, in: window.current_in };
  const rest = { moving: false, angle: 0, s: {}, ...here };
  const add = (name, type, x, y, hp, party) => {
    const [skin, cx] = window.G.classes[type].looks[0];
    const entity = window.add_character({
      id: name, name, type: "character", ctype: type, level: 60 + name.length, skin, cx: cx || {}, party,
      x: me.real_x + x, y: me.real_y + y, speed: 60, hp, max_hp: 12000, mp: 3000, max_mp: 5000,
      slots: {}, c: {}, q: {}, ...rest,
    });
    window.entities[name] = Object.assign(entity, here);
  };
  add("Brick", "warrior", -50, 20, 9100, me.party);
  add("Ember", "mage", 50, 30, 3400, me.party);
  add("Stranger", "rogue", 90, -30, 8000, "Other");
  ["goo", "bee", "crabx", "bigbird", "spider", "goo", "bee"].forEach((type, i) => {
    const { hp } = window.G.monsters[type];
    const entity = window.add_monster({
      id: "mob" + i, type, level: 1 + i, hp: hp * (0.35 + i / 12), max_hp: hp, speed: 20,
      x: me.real_x + 70 + (i % 4) * 14, y: me.real_y - 50 + Math.floor(i / 4) * 12,
      target: i % 2 ? "Brick" : me.id, ...rest,
    });
    window.entities["mob" + i] = Object.assign(entity, here);
  });
}

/** Own characters, in and out of sight. */
function seedRoster() {
  window.__holdSim = true;
  const own = (name, type, server) => {
    const [skin, cx] = window.G.classes[type].looks[0];
    return { name, id: name, type, skin, cx: cx || {}, level: 70, online: true, server };
  };
  window.X.characters.push(
    own("Brick", "warrior", "EU_I"), own("Ember", "mage", "EU_I"), own("Coinpurse", "merchant", "US_I"),
  );
  // the stock client calls this when its roster changes
  window.render_characters();
}

/** What the stock `hit` handler does with one hit, in its order. */
function burst() {
  const me = window.observing;
  const red = { color: "red" };
  const hit = (data) => {
    for (const fn of (window.socket._callbacks.$hit || []).slice()) {
      if (fn.name === "onHitSynthetic") fn(data);
    }
    window.draw_trigger(() => {
      const target = window.entities[data.id] || (data.id === me.id ? me : null);
      if (!target) return;
      if (data.reflect) window.d_text("REFLECT!", target, { color: "reflect", size: "huge" });
      if (data.word) window.d_text(data.word, target, { color: "#41338B", size: "huge" });
      if (data.crit) window.d_text("2X", target, { color: "crit", size: "huge" });
      if (data.damage) window.d_text("-" + data.damage, target, red);
      if (data.heal) window.d_text("+" + data.heal, target, { color: window.colors.heal });
    });
  };
  for (let i = 0; i < 7; i++) {
    hit({ id: "mob" + i, hid: "Brick", source: "cleave", aoe: true, damage: 900 + i * 313, crit: i > 4 ? 2 : 0 });
  }
  for (let i = 0; i < 4; i++) hit({ id: "mob" + i, hid: "Ember", damage: 2100 + i * 97, pid: "p1", splash: i > 0, source: "attack" });
  hit({ id: "mob2", hid: me.id, source: "attack", damage: 3333, word: "STAB!" });
  hit({ id: "mob3", hid: me.id, source: "attack", damage: 8214, crit: 2 });
  hit({ id: "Brick", hid: me.id, source: "partyheal", heal: 1450 });
  hit({ id: "Brick", hid: "mob1", reflect: 1 });
  window.setTimeout(() => hit({ id: "Brick", hid: "mob1", reflect: 1 }), 120);
  window.entities.mob1.s = { cursed: { ms: 9e3 }, stunned: { ms: 9e3 }, burned: { ms: 9e3, intensity: 4200 } };
  hit({ id: "mob1", hid: "Ember", source: "burn", damage: 840 });
  window.draw_trigger(() => {
    window.d_text("+500", me, { color: "mp", s: "mp" });
    window.d_text("+1234", me, { color: "gold" });
  });
}

// the installed Chrome, so no browser download is needed
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript(
    (settings) => {
      const key = "al-comm-ui-settings-v1";
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(settings));
    },
    { theme, themeFont, layoutProfileMode: "desktop", setupWizardDone: true },
  );
  // the overlay's simulator removes entities it did not make; hold it once the world is seeded
  await page.addInitScript(() => {
    const every = window.setInterval;
    window.setInterval = (fn, ...rest) =>
      every(String(fn).includes("syncSimToHost") ? () => window.__holdSim || fn() : fn, ...rest);
  });
  const settled = () =>
    page.waitForFunction(async () => {
      const images = [...document.images].every((image) => image.complete);
      // a frame after bars and icons stopped moving
      const still = document.getAnimations().every((motion) => motion.effect.getTiming().iterations === Infinity);
      await new Promise(requestAnimationFrame);
      return images && still;
    });
  const boot = async () => {
    await page.waitForFunction(() => window.game_loaded && window.observing && window.observing.drawn);
    await page.evaluate(seedRoster);
    await page.evaluate(seedEntities);
    await page.waitForSelector(".ecu-char:nth-child(4)", { timeout: 10000 });
    await page.evaluate(() => document.getElementById("ecu-overlay-dock")?.remove());
    await page.addStyleTag({ content: ".comm-pos-instance, .comm-pos-instanceRun { display: none !important }" });
    await settled();
  };
  await page.goto(FRAME, { waitUntil: "domcontentloaded" });
  await boot();
  const shot = (name, clip) => page.screenshot({ path: join(outDir, `${theme}-${name}.png`), clip });
  await shot("hud");
  const strip = await page.locator(".ecu-chrome-stack").boundingBox();
  await shot("strip", strip);
  await page.getByRole("button", { name: "Settings", exact: true }).first().click();
  await page.waitForSelector(".ecu-settings-seg");
  await shot("settings");
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: "#comm-ui, #bottom { visibility: hidden !important }" });
  // ECU re-attaches to a replaced socket within 5 s
  await page.waitForFunction(() => window.socket._callbacks.$hit?.some((fn) => fn.name === "onHitSynthetic"));
  await page.evaluate(seedEntities);
  await page.waitForFunction(() => window.entities.mob6?.drawn && window.entities.Brick?.drawn);
  await shot("names", { x: 560, y: 260, width: 560, height: 320 });
  // watch someone fresh: the client has dropped the first one by now
  await page.evaluate(() => void (window.observing = window.entities.Ember));
  await page.evaluate(burst);
  for (const ms of [250, 500]) {
    await page.waitForTimeout(ms);
    await shot(`fight-${ms}`, { x: 500, y: 130, width: 700, height: 480 });
  }
  console.log(JSON.stringify(await page.evaluate(() =>
    window.map.children.filter((node) => node.__ecuCombat).map((node) =>
      (node.visible ? "" : "(hidden) ") + node.text))));
  // the stock client swaps `observing` once the server confirms; the strip follows that
  await page.reload({ waitUntil: "domcontentloaded" });
  await boot();
  await page.evaluate(() => void (window.observing = window.entities.Ember));
  await page.waitForFunction(() =>
    document.querySelector(".ecu-char.is-active")?.title.startsWith("Ember"));
  await settled();
  await shot("strip-switched", strip);
  console.log("errors", JSON.stringify(errors));
} finally {
  await browser.close();
}
