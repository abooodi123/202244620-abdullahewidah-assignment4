// Prints presentation/slides.html to presentation/slides.pdf (one 16:9 page
// per slide) with the installed Chrome or Edge. Usage: npm run slides
const path = require("path");
const { pathToFileURL } = require("url");
const puppeteer = require("puppeteer-core");
const { CHROME_PATH } = require("./config");

(async () => {
  const source = path.resolve(__dirname, "..", "presentation", "slides.html");
  const output = path.resolve(__dirname, "..", "presentation", "slides.pdf");
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(pathToFileURL(source).href, { waitUntil: "networkidle0" });
  await page.pdf({ path: output, width: "1280px", height: "720px", printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log(`Wrote ${output}`);
})();
