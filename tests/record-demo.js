// Records presentation/demo-video.mp4: a captioned walkthrough of the live
// site in a real browser (Playwright), converted to H.264 MP4 with ffmpeg.
// Usage (from the tests folder): npm run demo-video
// Set DEMO_URL to record another copy of the site (for example a local server).
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const ffmpeg = require("ffmpeg-static");

const SITE = process.env.DEMO_URL || "https://abooodi123.github.io/202244620-abdullahewidah-assignment4/";
const OUTPUT = path.resolve(__dirname, "..", "presentation", "demo-video.mp4");
const SIZE = { width: 1280, height: 720 };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Caption bar and highlight ring, drawn on top of the page during recording.
const OVERLAY_CSS = `
  #demo-caption { position: fixed; left: 50%; bottom: 28px; z-index: 9999; max-width: 980px; transform: translateX(-50%);
    padding: 14px 26px; border-radius: 14px; background: rgba(16, 27, 25, 0.92); color: #eff7f1; box-shadow: 0 12px 40px rgba(0,0,0,.35);
    font: 600 22px/1.35 "Segoe UI", system-ui, sans-serif; text-align: center; transition: opacity .3s ease; }
  #demo-caption small { display: block; margin-top: 4px; color: #8ee0b1; font-size: 16px; font-weight: 600; }
  .demo-ring { outline: 4px solid #f5a524 !important; outline-offset: 4px !important; border-radius: 8px; transition: outline-color .2s ease; }
`;

async function main() {
  const videoDir = fs.mkdtempSync(path.join(os.tmpdir(), "demo-video-"));
  const browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: videoDir, size: SIZE }, colorScheme: "light" });
  const page = await context.newPage();

  const caption = async (text, sub = "") => {
    await page.evaluate(
      ([t, s, css]) => {
        if (!document.getElementById("demo-style")) {
          const style = document.createElement("style");
          style.id = "demo-style";
          style.textContent = css;
          document.head.append(style);
        }
        let bar = document.getElementById("demo-caption");
        if (!bar) {
          bar = document.createElement("div");
          bar.id = "demo-caption";
          document.body.append(bar);
        }
        bar.textContent = t;
        if (s) {
          const small = document.createElement("small");
          small.textContent = s;
          bar.append(small);
        }
      },
      [text, sub, OVERLAY_CSS]
    );
  };
  const ring = async (selector, on = true) => page.$eval(selector, (el, value) => el.classList.toggle("demo-ring", value), on).catch(() => {});
  const scrollTo = async (selector, offset = 90) => {
    await page.evaluate(([s, o]) => window.scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + window.scrollY - o, behavior: "smooth" }), [selector, offset]);
    await wait(1200);
  };
  const click = async (selector, pause = 900) => {
    await ring(selector);
    await wait(500);
    await page.click(selector);
    await wait(pause);
    await ring(selector, false);
  };

  // A clean first visit.
  await page.goto(SITE, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("portfolio-theme", "light");
  });
  await page.reload({ waitUntil: "networkidle" });
  // An outside service can fail for a moment; the demo should start from live data.
  for (let attempt = 0; attempt < 3 && !(await page.$(".weather-now")); attempt += 1) {
    const retry = await page.$("#weather .text-button");
    if (retry) await retry.click();
    await wait(3000);
  }
  await wait(1500);

  // 1. Hero, weather, countdown.
  await caption("Abdullah Ewidah: my personal portfolio web app", "SWE 363 · Assignment 4 · live on GitHub Pages");
  await wait(4000);
  await ring("#weather");
  await caption("Live Dhahran weather from the Open-Meteo API", "Cached for 15 minutes · clear messages if the service fails");
  await wait(3000);
  await click('input[name="temp-unit"][value="fahrenheit"] + span', 1500);
  await click('input[name="temp-unit"][value="celsius"] + span', 600);
  await ring("#weather", false);
  await scrollTo("#stats", 300);
  await caption("Live counters: graduation countdown, time on page, and visits", "One shared timer that pauses when the tab is hidden");
  await wait(3500);

  // 2. Command palette.
  await caption("Press Ctrl+K: quick actions for everything on the site");
  await wait(1500);
  await page.keyboard.press("Control+k");
  await wait(1200);
  await page.keyboard.type("dark", { delay: 180 });
  await caption("Fuzzy search: “dark” finds “Switch to dark theme”", "Arrow keys to move · Enter to run · Escape to close");
  await wait(2200);
  await page.keyboard.press("Enter");
  await wait(1800);

  // 3. Projects: levels and date sorting.
  await caption("Projects: choose your level, filter by area, sort by date");
  await scrollTo("#projects");
  await wait(2000);
  await click('input[name="project-view"][value="beginner"] + span', 1500);
  await caption("Beginner view: easier projects, each with a plain-language explanation");
  await wait(2500);
  await ring("#project-sort");
  await page.selectOption("#project-sort", "newest");
  await wait(1500);
  await ring("#project-sort", false);
  await page.evaluate(() => window.scrollBy({ top: 330, behavior: "smooth" }));
  await wait(3000);
  await scrollTo("#projects");
  await click('input[name="project-view"][value="advanced"] + span', 1500);
  await caption("Advanced view: harder projects, with technical highlights opened");
  await wait(3000);

  // 4. Lab.
  await caption("The Lab: a digital twin of a motor, simulated at 1,000 samples per second", "Inspired by my senior design project (a simplified simulation)");
  await scrollTo("#lab", 70);
  await wait(4500);
  await click('input[name="lab-fault"][value="imbalance"] + span', 300);
  await caption("Inject imbalance: the vibration at shaft speed grows…");
  await wait(3500);
  await ring("#lab-health");
  await caption("…and the detector diagnoses it, explains the cause, and times the detection", "Goertzel algorithm at 1×, 2×, 3× shaft speed · a diagnosis must hold 0.5 s");
  await wait(5000);
  await ring("#lab-health", false);
  await click('input[name="lab-fault"][value="bearing"] + span', 300);
  await caption("Bearing wear: sharp impacts raise the crest factor (peak ÷ RMS)");
  await wait(5000);
  await click('input[name="lab-fault"][value="none"] + span', 300);
  await caption("Remove the fault and the motor returns to healthy");
  await wait(3500);

  // 5. Personalize: sign in.
  await caption("Personalize: sign in with just a name (saved only in this browser)");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await wait(1200);
  await click("#prefs-open", 900);
  await page.type("#visitor-name", "Sara", { delay: 160 });
  await wait(500);
  await click("#name-form button[type=submit]", 1500);
  await page.keyboard.press("Escape");
  await ring("#greeting");
  await caption("The site now greets the visitor by name, here and on later visits", "One state store keeps every feature, and every open tab, in sync");
  await wait(4000);
  await ring("#greeting", false);

  // 6. GitHub.
  await caption("Live from the GitHub REST API: my public repositories", "Cached for 30 minutes · explains rate limits and outages");
  await scrollTo("#github");
  await wait(4500);

  // 7. Contact form rules.
  await caption("Contact form: rules that adapt to the visitor");
  await scrollTo("#contact-form", 100);
  await wait(1500);
  await ring("#topic");
  await page.selectOption("#topic", "Internship or job opportunity");
  await wait(1200);
  await ring("#topic", false);
  await caption("A job topic adds a required Company field");
  await wait(2500);
  await page.click("#email");
  await page.keyboard.type("sara@gmial.com", { delay: 90 });
  await page.click("#message");
  await wait(800);
  await ring("#email-hint");
  await caption("Common email typos get a one-click fix");
  await wait(3000);
  await click("#email-fix", 1200);
  await ring("#email-hint", false);
  await page.type("#message", "Hello! I'd like to discuss a summer internship.", { delay: 35 });
  await ring("#form-checklist");
  await caption("A live checklist shows exactly what is still needed before sending");
  await wait(3500);
  await ring("#form-checklist", false);

  // 8. Offline.
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await caption("Offline? The service worker still serves the whole site", "Installable as an app · network-first, so it never shows stale code");
  await wait(2000);
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(1500);
  await caption("Reloaded with no connection: the page, the Lab, and saved data all still work");
  await wait(4000);
  await context.setOffline(false);

  // 9. End card.
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await caption("abooodi123.github.io/202244620-abdullahewidah-assignment4", "Try it yourself, and press Ctrl+K · Thank you");
  await wait(5000);

  const raw = await page.video().path();
  await context.close();
  await browser.close();

  // WebM from Playwright → H.264 MP4 that plays everywhere (and is small).
  execFileSync(ffmpeg, ["-y", "-i", raw, "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-r", "25", "-movflags", "+faststart", "-an", OUTPUT], { stdio: "ignore" });
  console.log(`Wrote ${OUTPUT} (${(fs.statSync(OUTPUT).size / 1e6).toFixed(1)} MB)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
