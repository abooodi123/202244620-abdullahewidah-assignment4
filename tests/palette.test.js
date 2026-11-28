// Checks the command palette: Ctrl+K and the header button, fuzzy search,
// keyboard navigation (combobox pattern), running actions, context-aware
// actions, recent actions saved in the store, and the phone layout.
const puppeteer = require("puppeteer-core");
const { CHROME_PATH } = require("./config");
const SITE = process.argv[2];
const OUT = process.argv[3] || ".";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (label, cond) => console.log(`${cond ? "PASS" : "FAIL"} ${label}`);

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(SITE, { waitUntil: "domcontentloaded" });
  // Start from a known light theme (headless Chrome reports a dark system theme).
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("portfolio-theme", "light");
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(300);

  const isOpen = () => page.$eval("#palette", (d) => d.open);
  const labels = () => page.$$eval('#palette-list [role="option"]', (o) => o.map((x) => x.firstChild.textContent));
  const activeLabel = () => page.evaluate(() => document.getElementById(document.querySelector("#palette-input").getAttribute("aria-activedescendant")).firstChild.textContent);
  const openWithKeys = async () => {
    await page.keyboard.down("Control");
    await page.keyboard.press("k");
    await page.keyboard.up("Control");
    await wait(150);
  };
  const search = async (text) => {
    await page.$eval("#palette-input", (i) => (i.value = ""));
    await page.type("#palette-input", text);
    await wait(50);
  };

  check("header button visible", await page.$eval("#palette-open", (b) => !b.hidden));
  await openWithKeys();
  check("Ctrl+K opens the palette", await isOpen());
  check("search box has focus", (await page.evaluate(() => document.activeElement.id)) === "palette-input");
  const all = await labels();
  check(`all actions listed (${all.length})`, all.length >= 15 && all.includes("About me") && !all.some((l) => l.startsWith("Sign out")));
  check("first option active", (await activeLabel()) === "About me");

  // Fuzzy search: letters in order, best match first.
  await search("drk");
  check(`"drk" finds the dark theme (${(await labels())[0]})`, (await labels())[0] === "Switch to dark theme");
  await search("lab");
  check(`"lab" ranks the lab first (${(await labels())[0]})`, (await labels())[0].startsWith("Lab"));
  await search("fahrenheit");
  check("keywords match too (fahrenheit -> °F)", (await labels())[0] === "Show temperatures in °F");
  await search("zzqx");
  check("no match shows a hint", (await page.$eval("#palette-empty", (e) => !e.hidden)) && (await labels()).length === 0);
  await page.screenshot({ path: `${OUT}/palette-empty.png` });

  // Arrow keys move the active option (and wrap around).
  await search("show");
  const showing = await labels();
  await page.keyboard.press("ArrowDown");
  check("ArrowDown moves down", (await activeLabel()) === showing[1]);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  check("ArrowUp wraps to the last", (await activeLabel()) === showing[showing.length - 1]);
  check("aria-selected follows", await page.$eval('#palette-list [aria-selected="true"]', (o) => o.id === document.querySelector("#palette-input").getAttribute("aria-activedescendant")));

  // Enter runs the action and closes the palette.
  await search("dark theme");
  await page.keyboard.press("Enter");
  await wait(500);
  check("Enter runs it: theme is dark", (await page.$eval("html", (h) => h.dataset.theme)) === "dark");
  check("palette closed after running", !(await isOpen()));

  // Actions adapt to the current state, and recent ones come first.
  await openWithKeys();
  check("theme action now says light", (await labels()).includes("Switch to light theme"));
  check("recent action listed first", (await page.$eval(".palette-group", (g) => g.textContent)) === "Recent" && (await labels())[0] === "Switch to light theme");
  check("recent saved in the store", (await page.evaluate(() => localStorage.getItem("portfolio-recent-commands"))) === '["theme"]');

  // Going to a section scrolls there and focuses its heading.
  await search("lab digital");
  await page.keyboard.press("Enter");
  await wait(900);
  check("Go to Lab focuses its heading", (await page.evaluate(() => document.activeElement.id)) === "lab-title");
  check("URL updated to #lab", page.url().endsWith("#lab"));

  // A lab action drives the simulator.
  await openWithKeys();
  await search("break motor");
  await page.keyboard.press("Enter");
  await wait(2500);
  check("lab action injects bearing wear", (await page.$eval("#lab-status", (e) => e.textContent)).includes("bearing"));

  // Click works too; level actions change the project view.
  await openWithKeys();
  await search("beginners");
  await page.click('#palette-list [role="option"]');
  await wait(400);
  check("click runs: projects for beginners", (await page.evaluate(() => localStorage.getItem("portfolio-project-view"))) === "beginner");

  // Signed-in visitors get "Sign out", not "Sign in".
  await page.evaluate(() => localStorage.setItem("portfolio-visitor-name", "Sara"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(300);
  await openWithKeys();
  const signedIn = await labels();
  check("signed in: Sign out (Sara) offered", signedIn.includes("Sign out (Sara)") && !signedIn.includes("Sign in with my name"));
  await page.keyboard.press("Escape");
  await wait(100);
  check("Escape closes", !(await isOpen()));

  // Hidden sections are not offered as destinations.
  await page.evaluate(() => localStorage.setItem("portfolio-hidden-sections", '["github"]'));
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(300);
  await openWithKeys();
  check("hidden GitHub section not offered", !(await labels()).includes("GitHub repositories"));
  await page.keyboard.press("Escape");

  // Ctrl+K works even while typing in a form field.
  await page.focus("#message");
  await openWithKeys();
  check("Ctrl+K works from a text field", await isOpen());
  await page.keyboard.press("Escape");

  // Phone: the header button opens it.
  await page.setViewport({ width: 390, height: 844 });
  await wait(300);
  await page.click("#palette-open");
  await wait(300);
  check("button opens it on a phone", await isOpen());
  await page.screenshot({ path: `${OUT}/palette-phone.png` });

  check("no page errors", errors.length === 0);
  if (errors.length) console.log("errors:", errors);
  await browser.close();
})();
