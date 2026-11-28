// Checks production features: the web app manifest and icons, the service
// worker (installs, then serves the site with no network), offline notices,
// the 404 page, and social-preview metadata. Service workers only run over
// http(s), so this suite starts its own small server.
const http = require("http");
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");
const { CHROME_PATH } = require("./config");
const OUT = process.argv[3] || ".";
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (label, cond) => console.log(`${cond ? "PASS" : "FAIL"} ${label}`);

// Serves the site like GitHub Pages would, including 404.html for missing files.
function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(ROOT, urlPath === "/" ? "index.html" : urlPath);
    let status = 200;
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(ROOT, "404.html");
      status = 404;
    }
    res.writeHead(status, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

(async () => {
  const server = await serve();
  const base = `http://localhost:${server.address().port}/`;
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(base, { waitUntil: "networkidle0" });

  // Manifest and icons.
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    const data = await (await fetch(link.href)).json();
    const icons = await Promise.all(data.icons.map(async (icon) => ({ ...icon, ok: (await fetch(new URL(icon.src, link.href))).ok })));
    return { ...data, icons };
  });
  check("manifest: name, start_url, standalone", Boolean(manifest.name && manifest.short_name) && manifest.start_url === "./" && manifest.display === "standalone");
  check("manifest: 192 and 512 icons, one maskable, all load", ["192x192", "512x512"].every((s) => manifest.icons.some((i) => i.sizes === s)) && manifest.icons.some((i) => i.purpose === "maskable") && manifest.icons.every((i) => i.ok));
  check("apple touch icon loads", await page.evaluate(async () => (await fetch(document.querySelector('link[rel="apple-touch-icon"]').href)).ok));

  // Social preview metadata.
  const meta = await page.evaluate(() => Object.fromEntries(["og:image", "og:url", "twitter:card"].map((k) => [k, (document.querySelector(`meta[property="${k}"], meta[name="${k}"]`) || {}).content])));
  check("og:image, og:url, twitter card set", meta["og:image"].endsWith("social-preview.png") && meta["og:url"].startsWith("https://") && meta["twitter:card"] === "summary_large_image");
  check("social preview image exists", fs.existsSync(path.join(ROOT, "assets/images/social-preview.png")));

  // Service worker installs and takes control.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "networkidle0" });
  check("service worker controls the page", await page.evaluate(() => Boolean(navigator.serviceWorker.controller)));
  const cached = await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("portfolio-")).length);
  check("core files cached", cached === 1);

  // Offline: the whole page still loads from the cache.
  await page.setOfflineMode(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await wait(150);
  check("offline notice shown", (await page.$eval("#toast", (t) => t.textContent)).includes("offline"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(800);
  check("page loads with no network", (await page.$eval("h1", (h) => h.textContent)).includes("Engineering ideas"));
  check("styles load offline", await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes("Segoe") || getComputedStyle(document.querySelector(".hero")).paddingTop !== "0px"));
  check("scripts run offline (lab works)", (await page.$eval("#lab-score", (e) => e.textContent)) !== "");
  check("weather shows its saved reading offline", /\d+°C/.test(await page.$eval("#weather", (e) => e.textContent)));
  // With no saved reading, the card says why there is no weather.
  await page.evaluate(() => localStorage.removeItem("portfolio-weather"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(800);
  check("weather explains it is offline", (await page.$eval("#weather", (e) => e.textContent)).toLowerCase().includes("offline"));
  await page.screenshot({ path: `${OUT}/offline.png` });
  await page.setOfflineMode(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await wait(150);
  check("back-online notice shown", (await page.$eval("#toast", (t) => t.textContent)).includes("Back online"));

  // Opening index.html as a file skips the service worker without errors.
  const filePage = await browser.newPage();
  const fileErrors = [];
  filePage.on("pageerror", (e) => fileErrors.push(e.message));
  await filePage.goto(`file:///${path.join(ROOT, "index.html").replace(/\\/g, "/")}`, { waitUntil: "domcontentloaded" });
  await wait(500);
  check("file:// page: no service worker, no errors", fileErrors.length === 0);
  await filePage.close();

  // The 404 page.
  const missing = await browser.newPage();
  const response = await missing.goto(`${base}no/such/page`, { waitUntil: "domcontentloaded" });
  check("missing page returns 404 with a friendly page", response.status() === 404 && (await missing.$eval("h1", (h) => h.textContent)).includes("could not be found"));
  check("404 page links home", await missing.$eval("a.primary", (a) => a.href.endsWith("/202244620-abdullahewidah-assignment4/")));
  await missing.screenshot({ path: `${OUT}/404.png` });
  await missing.close();

  check("no page errors", errors.length === 0);
  if (errors.length) console.log("errors:", errors);
  await browser.close();
  server.close();
})();
