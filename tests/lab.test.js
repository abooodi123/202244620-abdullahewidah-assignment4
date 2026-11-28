// Checks the digital twin lab: every fault is detected and explained, the
// half-second confirmation, pausing (by button, off screen, and for reduced
// motion), and that the section is hidden without JavaScript.
const puppeteer = require("puppeteer-core");
const { CHROME_PATH } = require("./config");
const SITE = process.argv[2];
const OUT = process.argv[3] || ".";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (label, cond) => console.log(`${cond ? "PASS" : "FAIL"} ${label}`);

async function open(browser, { reducedMotion = false } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });
  if (reducedMotion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(SITE, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.querySelector("#lab").scrollIntoView());
  await wait(400);
  return { page, errors };
}

const text = (page, sel) => page.$eval(sel, (el) => el.textContent.trim());
const state = (page) => page.$eval("#lab-health", (el) => el.dataset.state);

async function inject(page, fault, severity) {
  await page.$eval("#lab-severity", (el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event("input"));
  }, severity);
  await page.click(`input[name="lab-fault"][value="${fault}"] + span`);
}

// Waits until the reported state matches, or gives up after `ms`.
async function waitForState(page, expected, ms = 4000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if ((await state(page)) === expected) return Date.now() - start;
    await wait(100);
  }
  return -1;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true });

  let { page, errors } = await open(browser);
  check("Lab link in the navigation", Boolean(await page.$('.nav-links a[href="#lab"]')));
  check("canvas sized to the screen", await page.$eval("#lab-canvas", (c) => c.width === Math.round(c.clientWidth * devicePixelRatio)));
  check("starts healthy", (await state(page)) === "healthy" && Number(await text(page, "#lab-score")) >= 80);
  check("log shows monitoring started", (await text(page, "#lab-log")).includes("Monitoring started"));

  // Each fault at 60% is diagnosed with its own explanation.
  for (const [fault, phrase] of [["imbalance", "imbalance"], ["bearing", "bearing wear"], ["looseness", "looseness"]]) {
    await inject(page, fault, 60);
    const took = await waitForState(page, "fault");
    const status = await text(page, "#lab-status");
    check(`${fault} detected as a fault in ${took} ms ("${status.slice(0, 60)}…")`, took >= 0 && status.toLowerCase().includes(phrase));
    check(`${fault}: score below 60`, Number(await text(page, "#lab-score")) < 60);
    check(`${fault}: log gives the detection delay`, /Detected \d+\.\d s after the fault began/.test(await text(page, "#lab-log")));
    if (fault === "bearing") await page.screenshot({ path: `${OUT}/lab-bearing.png` });
    await inject(page, "none", 60);
    check(`${fault}: back to healthy after removing it`, (await waitForState(page, "healthy")) >= 0);
  }

  // A milder fault is only a warning.
  await inject(page, "imbalance", 30);
  check("imbalance at 30% is a warning", (await waitForState(page, "warning")) >= 0);

  // The half-second hold: right after a change, nothing is reported yet.
  await inject(page, "none", 30);
  await waitForState(page, "healthy");
  await inject(page, "looseness", 100);
  await wait(150);
  check("no instant flip (waits to confirm)", (await state(page)) === "healthy");
  check("confirmed shortly after", (await waitForState(page, "fault")) >= 0);

  // Pause button stops the signal.
  await page.click("#lab-play");
  const frozen = await text(page, "#lab-rms");
  await wait(600);
  check("Pause freezes the metrics", (await text(page, "#lab-rms")) === frozen && (await page.$eval("#lab-play", (b) => b.getAttribute("aria-pressed"))) === "true");
  await inject(page, "none", 60);
  check("a change while paused is shown at once", (await state(page)) === "healthy");
  await page.click("#lab-play");

  // Scrolling away stops the animation loop.
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(300);
  const offscreen = await text(page, "#lab-rms");
  await wait(600);
  check("off screen: the loop stops", (await text(page, "#lab-rms")) === offscreen);
  check("no page errors", errors.length === 0);
  await page.close();

  // Reduced motion: starts paused, and changes still show immediately.
  ({ page, errors } = await open(browser, { reducedMotion: true }));
  check("reduced motion starts paused", (await text(page, "#lab-play")) === "Play");
  await inject(page, "bearing", 80);
  check("paused fault reported immediately", (await state(page)) === "fault" && (await text(page, "#lab-status")).includes("bearing"));
  await page.close();

  // Phone layout.
  page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(SITE, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.querySelector("#lab").scrollIntoView());
  await wait(500);
  check("no horizontal overflow on a phone", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `${OUT}/lab-phone.png` });
  await page.close();

  // Without JavaScript the lab is hidden (it cannot work).
  page = await browser.newPage();
  await page.setJavaScriptEnabled(false);
  await page.goto(SITE, { waitUntil: "domcontentloaded" });
  check("hidden without JavaScript", await page.$eval("#lab", (el) => getComputedStyle(el).display === "none"));
  await page.close();

  await browser.close();
})();
