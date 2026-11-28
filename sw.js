/* ==========================================================================
   Service worker: lets the portfolio open and work without a connection.
   - Every file on this site: network first, so visitors always get the
     newest version when online, and the HTML, CSS, and JavaScript always
     match. The saved copy is used only when the network fails. (Serving
     cached files first would be faster, but right after a deploy it could
     pair new HTML with old JavaScript.)
   - API calls (GitHub, weather) go straight to the network: the page keeps
     its own timestamped copies and explains when data is old.
   Change VERSION whenever the list of core files changes.
   ========================================================================== */

const VERSION = "v1";
const CACHE = `portfolio-${VERSION}`;

// Paths are relative to this file, so the site works under any folder
// (for example /202244620-abdullahewidah-assignment4/ on GitHub Pages).
const CORE_FILES = [
  "./",
  "index.html",
  "css/styles.css",
  "js/script.js",
  "manifest.webmanifest",
  "assets/images/favicon.svg",
  "assets/images/icon-192.png",
  "assets/images/yolo-quantization.svg",
  "assets/images/digital-twin.svg",
  "assets/images/gesture-iot.svg",
  "assets/images/portfolio-site.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE_FILES)));
  self.skipWaiting(); // Take over without waiting for every old tab to close.
});

// Remove caches from older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("portfolio-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Only same-origin GET requests are handled; everything else (APIs) passes through.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Save only good responses, so an error page never replaces a saved file.
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: request.mode === "navigate" });
        // Offline and never visited this exact page: show the home page instead.
        return cached || (request.mode === "navigate" ? caches.match("index.html") : Response.error());
      })
  );
});
