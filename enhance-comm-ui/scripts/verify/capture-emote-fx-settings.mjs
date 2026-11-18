/**
 * Overlay harness: Settings → Drawings → Emotes (Off/Own/On + Preview).
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "shots", "emote-fx");
mkdirSync(outDir, { recursive: true });

const FRAME =
  "http://127.0.0.1:3927/overlay/frame?embed=1&view=desktop&engine_mode=canvas";

async function boot(page, emoteFx) {
  await page.addInitScript((prefs) => {
    localStorage.setItem(
      "al-comm-ui-settings-v1",
      JSON.stringify({
        layoutProfileMode: "desktop",
        setupWizardDone: true,
        whatsNewSeenVersion: "99.0.0",
        changelogSeenId: "0.19.5",
        emoteFx: prefs,
        toursCompleted: {
          intro: true,
          meters: true,
          combat: true,
          coop: true,
          layout: true,
          market: true,
          bank: true,
          "buff-info": true,
          "paperdoll-gear": true,
        },
      }),
    );
  }, emoteFx);

  await page.goto(FRAME, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });

  await page.waitForFunction(
    () => !!(window.game_loaded && document.getElementById("comm-ui")),
    { timeout: 120000 },
  );
  await page.waitForTimeout(800);
}

async function openEmoteSettings(page) {
  await page.locator('#comm-ui button[title="Settings"]').first().click();
  await page.waitForSelector(".ecu-settings-nav-btn", { timeout: 15000 });
  await page.evaluate(() => {
    const nav = Array.from(
      document.querySelectorAll(".ecu-settings-nav-btn"),
    ).find((b) => /Drawings/i.test(b.textContent || ""));
    nav?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  });
  await page.waitForSelector("#ecu-sec-emotes", { timeout: 15000 });
  await page.evaluate(() => {
    document
      .getElementById("ecu-sec-emotes")
      ?.scrollIntoView({ block: "start" });
  });
  await page.waitForTimeout(250);
}

async function captureState(page, name, emoteFx) {
  await boot(page, emoteFx);
  await openEmoteSettings(page);

  const modal = page.locator(".ecu-settings-modal").first();
  const modalShot = join(outDir, `${name}-modal.png`);
  await modal.screenshot({ path: modalShot });

  const section = page.locator("#ecu-sec-emotes");
  const box = await section.boundingBox();
  const pane = page.locator(".ecu-settings-pane").first();
  const paneBox = await pane.boundingBox();
  let sectionShot = null;
  if (box && paneBox) {
    sectionShot = join(outDir, `${name}-section.png`);
    await page.screenshot({
      path: sectionShot,
      clip: {
        x: paneBox.x,
        y: Math.max(box.y - 8, paneBox.y),
        width: paneBox.width,
        height: Math.min(620, paneBox.y + paneBox.height - box.y + 8),
      },
    });
  }

  const probe = await page.evaluate(() => {
    const sec = document.getElementById("ecu-sec-emotes");
    const segs = Array.from(
      document.querySelectorAll(
        '.ecu-settings-pane [role="group"][aria-label]',
      ),
    ).map((el) => {
      const on = el.querySelector("button.is-on");
      return {
        label: el.getAttribute("aria-label") || "",
        value: on?.textContent?.trim() || null,
      };
    });
    const previews = document.querySelectorAll(
      ".ecu-settings-emote-preview",
    ).length;
    const icons = document.querySelectorAll(
      ".ecu-settings-emote-icon, .ecu-settings-emote-id .ecu-game-icon",
    ).length;
    const raw = JSON.parse(
      localStorage.getItem("al-comm-ui-settings-v1") || "{}",
    );
    return {
      section: !!sec,
      segCount: segs.length,
      segs: segs.slice(0, 8),
      previews,
      icons,
      stored: raw.emoteFx || null,
      muteInstalled: !!window.__ecuEmoteFxMuteInstalled,
    };
  });

  return { modalShot, sectionShot, probe };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
});

const report = { ok: false, defaults: null, filtered: null };

try {
  report.defaults = await captureState(page, "defaults", {
    mode: "on",
    byId: {},
  });

  report.filtered = await captureState(page, "filtered", {
    mode: "own",
    byId: { fart: "off", jump: "off", wiggle: "on" },
  });

  report.ok =
    !!report.defaults.probe.section &&
    !!report.filtered.probe.section &&
    report.defaults.probe.segCount >= 5 &&
    report.defaults.probe.previews >= 5 &&
    report.filtered.probe.stored?.mode === "own" &&
    report.filtered.probe.stored?.byId?.fart === "off";
} catch (err) {
  report.error = String(err && err.message ? err.message : err);
  try {
    await page.screenshot({
      path: join(outDir, "error.png"),
      fullPage: false,
    });
  } catch {
    /* ignore */
  }
}

await browser.close();
writeFileSync(join(outDir, "emote-fx-capture.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
