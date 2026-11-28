# Technical Documentation

This document explains how the finished portfolio works:

- its structure;
- the state store and the two API integrations;
- the Lab's signal processing;
- the command palette;
- offline support;
- the choices made for performance, compatibility, accessibility, and security.

Sections 3–5 describe parts built in Assignment 3. Sections 6–8 are new in Assignment 4. For setup and the user guide, see the [README](../README.md).

## Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [State management](#3-state-management)
4. [API integration](#4-api-integration)
5. [Complex logic](#5-complex-logic)
6. [Lab: digital twin simulator](#6-lab-digital-twin-simulator)
7. [Command palette](#7-command-palette)
8. [Offline support and deployment](#8-offline-support-and-deployment)
9. [Features carried over from Assignment 2](#9-features-carried-over-from-assignment-2)
10. [Data and storage](#10-data-and-storage)
11. [Performance](#11-performance)
12. [Compatibility](#12-compatibility)
13. [Accessibility](#13-accessibility)
14. [Security and privacy](#14-security-and-privacy)
15. [Testing and tooling](#15-testing-and-tooling)
16. [Known limitations and next steps](#16-known-limitations-and-next-steps)

---

## 1. Overview

| | |
| --- | --- |
| Type | Static single-page web app, installable, with offline support |
| Languages | HTML5, CSS3, JavaScript (ES2020, one classic script, no modules), plus a service worker |
| Runtime dependencies | None |
| External services | GitHub REST API (`GET /users/abooodi123/repos`) and Open-Meteo forecast API (`GET /v1/forecast`), neither needs a key |
| Hosting | GitHub Pages (HTTPS), with `404.html` for missing addresses |
| Test tools (optional) | `puppeteer-core` (in-page suites), Playwright (cross-browser, demo video), Lighthouse 12, `ffmpeg-static` (video encoding) |
| Size (gzip) | HTML 10.4 KB, CSS 12.3 KB, JS 31.0 KB, service worker 1.3 KB; 7 KB of SVG illustrations |

---

## 2. Architecture

### 2.1 Progressive enhancement

The HTML is complete and readable on its own, and JavaScript adds features on top of it.

| Without JavaScript | With JavaScript |
| --- | --- |
| All projects, with dates, levels, highlights, and *In plain words* notes | Level views, search, filters, sorting, collapsible highlights |
| All About panels in order | Tabs |
| The browser's own form validation | Custom rules, the company field, typo hints, checklist, drafts |
| A link to my GitHub profile | Live repository cards |
| No weather card and no stats band (both need live data) | Live weather, countdown, time on page, and visits |
| No Lab (a simulation needs JavaScript) | The digital twin Lab |
| Header and menu links | The command palette (Ctrl+K) |

Controls that only work with JavaScript start `hidden` in the HTML, and the script reveals them once it has set them up. A small inline script in `<head>` adds a `js` class to `<html>` and applies the saved theme before the first paint. CSS uses `.js` for any state that only JavaScript can undo, such as collapsed highlights or hidden plain-language notes.

### 2.2 JavaScript structure

`script.js` is one classic script loaded with `defer`. ES modules were not used, because browsers block module scripts on `file://` pages, and the site should open with a double-click.

```text
Helpers            $, $$, createSafeStorage, debounce, normalizeText, replayAnimation,
                   createElement, timeAgo, onMediaChange
Shared API code    apiError, fetchJson, createApiCache                       (A3)
State              STATE_SCHEMA, createStore → store                         (A3)
Lab                twinSample, goertzelAmplitude, analyseVibration,
                   describeDiagnosis                                         (A4)
Palette            fuzzyScore, goToSection, paletteCommands                  (A4)
Features           initTheme · initNavigation · initGreeting · initWeather ·
                   initTimers · initPersonalize · initAboutTabs ·
                   initProjectExplorer · initTwinLab (A4) · initGitHubRepos ·
                   initCopyEmail · initContactForm · initCommandPalette (A4) ·
                   initOfflineSupport (A4) · initScrollEffects · initFooterYear
Service worker     sw.js (a separate file; see §8)                            (A4)
Start-up           [...features].forEach(init => try { init() } catch { console.error })
```

Each feature starts inside its own `try…catch`, so a failure in one feature never stops the others.

### 2.3 How data flows

```text
visitor action ──► store.set(name, value) ──► validates, saves to localStorage
                                              └─► notifies subscribers ──► features re-render
another tab ─────► "storage" event ──────────► store reloads that value ──► same subscribers
API ─────────────► fetchJson ─► createApiCache ─► feature state ─► render()
```

---

## 3. State management

### 3.1 The store

Everything the site remembers about a visitor is declared in one schema:

```js
const STATE_SCHEMA = {
  theme:          { key: "portfolio-theme",           fallback: "system",  format: "text", isValid: … },
  visitorName:    { key: "portfolio-visitor-name",    fallback: "",        format: "text", isValid: … },
  hiddenSections: { key: "portfolio-hidden-sections", fallback: [],        format: "json", isValid: … },
  githubForks:    { key: "portfolio-github-forks",    fallback: false,     format: "json", isValid: … },
  projectView:    { key: "portfolio-project-view",    fallback: "all",     format: "text", isValid: … },
  tempUnit:       { key: "portfolio-temp-unit",       fallback: "celsius", format: "text", isValid: … },
  visits:         { key: "portfolio-visits",          fallback: 0,         format: "json", isValid: … },
};
```

`createStore(schema)` returns a small publish/subscribe API:

| Method | What it does |
| --- | --- |
| `get(name)` | Returns the current value from memory, without touching storage. |
| `set(name, value)` | Rejects invalid values with a `TypeError`, saves the value (or removes the key when it equals the default), and notifies subscribers if it changed. |
| `reset(name)` | Sets the default. |
| `names()` | Lists every setting; used by *Reset all preferences*. |
| `subscribe(name, fn, { now })` | Calls `fn(value)` on every change; with `now: true`, also right away. |

**Design choices:**

- **Validate on load and on save.** A damaged or out-of-date saved value is replaced by its default. For example, `hiddenSections = "{not json"` or a visitor name of `<script>`.
- **Defaults are not stored.** An empty `localStorage` means "all defaults". Resetting therefore clears the keys, which is what a privacy-minded visitor expects.
- **Text values keep the Assignment 2 format.** The theme is stored as `dark`, not `"dark"`, so the inline `<head>` script can still read it before the first paint.
- **Sync between tabs.** The browser fires a `storage` event in every *other* tab when `localStorage` changes. The store reloads the affected value and notifies the same subscribers. Because of this, no feature needs any extra code to stay in sync.
- **Two paths for the project level.** A shared link like `?view=advanced` must take priority over the saved level without overwriting it. So `setView()` is called directly as well as through the store. If the visitor picks the level that is already saved, `store.set` sees no change, but the view must still update.

### 3.2 Simulated login (Personalize dialog)

- The header's person button opens a native `<dialog>` with `showModal()`. That gives focus trapping, **Escape** to close, and an inert background for free. A click on the backdrop also closes it.
- **Sign in** checks the name with `checkVisitorName`:
  - extra spaces are collapsed;
  - the name must be 2–30 characters;
  - only letters from any language, spaces, hyphens, apostrophes, and periods are allowed (`/^[\p{L}\p{M}][\p{L}\p{M} '.-]*$/u`).

  This means an Arabic name like "عبدالله" works.
- When `visitorName` changes, these features update through their subscriptions:

  | Subscriber | What it shows |
  | --- | --- |
  | The header button | The visitor's initial on an accent circle |
  | The greeting | "Good evening, Sara" |
  | The visit note | "Welcome back, Sara." |
  | The contact form | The name in an **empty** Name field (it never overwrites typing) |

- **Sign out** resets `visitorName`, and the same subscribers undo their changes.

### 3.3 Visible sections

Elements marked `data-hideable="Label"` (the weather card, the stats band, the GitHub section) each get a switch in the dialog, created by the script. Hidden sections get the class `is-user-hidden` (`display: none !important`), and so does their navigation link, if they have one.

A class is used instead of the `hidden` attribute so that each feature can still control its own `hidden` state, for example while loading, without the two interfering.

A hidden GitHub section is never on screen, so its `IntersectionObserver` never fires and no API request is made.

---

## 4. API integration

### 4.1 Shared helpers

**`fetchJson(url, { timeoutMs, headers })`**, used by both APIs:

1. If `navigator.onLine` is false, it throws `offline` straight away.
2. An `AbortController` cancels the request after the timeout (`timeout`).
3. If `fetch` rejects, the error is `network`.
4. If the response is not OK:
   - `429`, or `403` with `x-ratelimit-remaining: 0`, is `rate-limit` (with the reset time);
   - `404` is `not-found`;
   - anything else is `http` (with the status code).
5. If the body is not valid JSON, the error is `http`.

**`createApiCache(key, maxAgeMinutes, isValidData)`** returns `read()`, `write(data)`, and `isFresh(entry)`, and stores `{ savedAt, data }`. A damaged entry, or one that fails `isValidData`, is ignored.

### 4.2 GitHub repositories

These work as in Assignment 2: loaded when the section comes near the screen, cached for 30 minutes, with an older copy used as a fallback. They now use the shared helpers. The cache moved to a new key, `portfolio-github-repos`.

Both assignment sites live on the same `abooodi123.github.io` origin and so share `localStorage`. With the new key, the two sites can't overwrite each other's cache in a different format.

### 4.3 Dhahran weather (Open-Meteo)

```text
GET https://api.open-meteo.com/v1/forecast?latitude=26.29&longitude=50.11
    &current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day
    &timezone=Asia/Riyadh
```

**Steps:**

1. **Read the cache.** A reading less than 15 minutes old is shown immediately with no request. The service itself updates its current values every 15 minutes.
2. **Otherwise, show a skeleton** (or the older reading, if there is one), then fetch with an 8-second timeout.
3. **Validate.** All five numbers must be finite, or the response is rejected as `http`. A visitor never sees "NaN°C".
4. **Describe.** `describeWeatherCode(code, isDay)` turns the WMO weather code into words and an icon: clear (sun or moon), partly cloudy, overcast, fog, drizzle, rain, snow, or thunderstorm.
5. **Add a remark.** `weatherRemark()` checks rules in order of importance, and the first match wins:
   1. thunderstorm;
   2. rain ("a rare sight in the Eastern Province");
   3. 40 °C or hotter;
   4. 30 °C or hotter with humidity of 70% or more;
   5. 15 °C or cooler;
   6. otherwise, no remark.
6. **Units.** Data always arrives in °C, and `formatTemperature` converts it on the page, so changing `tempUnit` needs no request.
7. **Errors.** With no saved copy, the card shows a specific message and **Try again**. With an older copy, it shows that copy and adds "Showing the reading from 2 hours ago."
8. **Refreshing.** The card does not poll. When the visitor returns to the tab and the reading is stale, it reloads, and it retries when the `online` event fires. The "updated … ago" text is refreshed every minute while the tab is visible.

| Error kind | Message on the weather card |
| --- | --- |
| `offline` | You're offline, so the Dhahran weather can't load. It will load once you reconnect. |
| `timeout` | The weather service is slow to respond right now. |
| `rate-limit` | The weather service is busy right now. |
| `http`, `network`, `not-found` | The weather in Dhahran is unavailable right now. |

---

## 5. Complex logic

### 5.1 Project explorer: level → area → search → sort

Each card carries `data-date="2026-01"` and `data-level="intermediate"`, along with the Assignment 2 attributes. The dates are approximate, to the month.

```js
const isVisible = (project, { view, filter, terms }) =>
  matchesView(project, view) && matchesFilter(project, filter) && matchesSearch(project, terms);
```

`PROJECT_VIEWS` holds each level's rules:

| View | Shows levels | Plain-language notes | Highlights | Message |
| --- | --- | --- | --- | --- |
| `all` (Everyone) | beginner, intermediate, advanced | hidden | as the visitor left them | none |
| `beginner` | beginner, intermediate | shown | closed | "New to engineering? …" |
| `advanced` | intermediate, advanced | hidden | opened | "Here for the technical details? …" |

**Sorting.** Sorters include `newest` and `oldest`. `"YYYY-MM"` strings sort correctly as plain text, and ties fall back to the featured order, so cards never jump around.

**Empty-state diagnosis.** When nothing is visible, the code relaxes one step at a time:

```text
inOtherAreas  = projects visible if the area were "all"
atOtherLevels = projects visible if the level were "all"
both > 0  → "… Choose “All” areas to see N projects, or “Everyone” to see M."
only area → "… N projects in other areas match. Choose “All” …"
only level→ "… M projects at other levels match. Choose “Everyone” …"
search    → "Nothing mentions “x”. Check the spelling …"
otherwise → "There are no projects in this area yet."
```

The URL keeps `?q=`, `area=`, `sort=`, and `view=` (defaults are left out), so any view can be shared.

### 5.2 Contact form rules

| Step | Rule |
| --- | --- |
| Which fields are active | `activeFields()` = name, email, message, and **company only if** the topic is "Internship or job opportunity" |
| Show or hide | `updateCompanyField()` reveals the field and makes it `required`. Hiding it also clears its error and its "touched" state, so a hidden field can never block sending. |
| Live checklist | `updateChecklist()` checks every active field silently and ticks it off, showing "3 of 4 ready" or "Ready to send". |
| Typo suggestion | `suggestEmail()` looks up the domain in `EMAIL_DOMAIN_FIXES` after the field loses focus. Some typos are valid addresses (`gmail.co`), so this is a suggestion with a one-click fix, never an error. |
| Submit | 1) Validate every active field. 2) If any fails, show "Almost there" and focus the first invalid field. 3) Only when all pass, build the subject (with the company in brackets) and body, then open the `mailto:` draft. |

The draft saved in `localStorage` includes the topic and company, and restoring a job-topic draft brings the company field back.

### 5.3 Timers

**One ticker.** `createTicker()` keeps a single 1-second `setInterval` for every counter. It stops on `visibilitychange` when the tab is hidden and restarts (with an immediate tick) when the tab is visible again.

**Graduation countdown.** `graduationPhase(now)` returns one of three phases:

| Phase | When | Display |
| --- | --- | --- |
| `before` | before 1 Dec 2026, 00:00 Dhahran time (UTC+3) | `7d 19h 25m 10s`, with the units updated in place each second |
| `during` | December 2026 | "This month!" |
| `after` | from January 2027 | "Complete" |

The phase-dependent text is rebuilt only when the phase changes.

**Time on page.** This counts visible time only:

```text
elapsed = time banked from earlier visible stretches + (now − visibleSince, if visible)
```

It uses `performance.now()`, which is not affected by changes to the system clock.

**Visits.** The `visits` count goes up once per browser session. A `sessionStorage` flag (`portfolio-visit-counted`) stops reloads from counting. The label uses `Intl.PluralRules({ type: "ordinal" })` for "1st, 2nd, 3rd, 4th…".

---

## 6. Lab: digital twin simulator

The Lab explains the idea behind my senior design project (a mechanical-health digital twin) by letting visitors break a simulated motor. The page says it is a simplified simulation, not the project's real model or data.

### 6.1 Signal model

`twinSample(t, fault, severity)` returns one vibration sample (in g) at time `t`. The motor turns at 25 Hz (1,500 RPM), and samples are generated at 1 kHz.

| Fault | Model | What a real machine shows |
| --- | --- | --- |
| None | `sin(2π·25·t)` + small noise | A clean vibration at shaft speed |
| Imbalance | The 1× amplitude multiplied by `1 + 1.6·severity` | Uneven mass makes the shaft-speed vibration stronger |
| Looseness | Adds 2× and 3× harmonics (`0.9·s` and `0.6·s`) | Loose mounting creates harmonics of the shaft speed |
| Bearing wear | Adds a short decaying 230 Hz ring 89 times a second (`5.5·s·e^(−400τ)`) | A damaged race is struck about 3.57 times per turn, causing sharp impacts |

Samples go into a `Float32Array` **ring buffer** holding the newest second (1,000 samples). Adding a sample overwrites the oldest one, so nothing is reallocated.

### 6.2 Analysis

Every 100 ms, `analyseVibration()` measures the newest second:

- **RMS:** the signal's energy, `√(Σx²/N)`.
- **Peak:** the largest absolute value.
- **Crest factor:** peak ÷ RMS. A pure sine wave has about 1.41. Sharp impacts raise the crest factor much more than the RMS, which is why it detects bearing wear.
- **The 1×, 2×, and 3× amplitudes, using the Goertzel algorithm.** Goertzel computes the strength of one chosen frequency with a simple two-term recursion: `s = x + 2cos(ω)·s₁ − s₂`. A full FFT computes every frequency in O(N log N); three Goertzel runs cost 3·N steps and give exactly the three frequencies needed. A one-second window puts 25, 50, and 75 Hz on exact frequency bins, so no leakage correction is needed.

### 6.3 Diagnosis

Each indicator is scaled so that 0 means healthy and 1 means a clear fault:

| Indicator | Healthy | Fault |
| --- | --- | --- |
| Imbalance: 1× amplitude | 1.0 | 1.6 |
| Looseness: (2× + 3×) ÷ 1× | 0.05 | 0.6 |
| Bearing wear: crest factor | 1.6 | 3.0 |

**Choosing the result:**

- The worst indicator decides the outcome: **fault** at 1 or more, **warning** at 0.45 or more, otherwise **healthy**.
- The health score is `100 − 40 × level`, kept between 0 and 100. So healthy scores above 82, a warning scores 60–82, and a fault scores below 60.
- `describeDiagnosis()` turns the result into plain language, for example: "Fault, bearing wear: sharp impacts (crest factor 3.5). Typical cause: a damaged bearing race."

**Tuning.** The thresholds were tuned by measuring every fault at 10%, 30%, 60%, and 100% severity. Each fault is healthy at 10%, a warning at 30%, and a fault from 60%. Bearing wear levels off at high severity, because the impacts also raise the RMS, as in real crest-factor readings.

**Confirmation.** A new diagnosis must hold for 0.5 s before it is reported, so sensor noise near a threshold can't make the result flicker. While the lab is paused, changes are reported at once. Otherwise a paused change would show a new score with an old status; the tests found exactly that.

The log records each confirmed change with the time and the **detection delay** (the time since the fault started, about 0.6–1.3 s).

### 6.4 Rendering and efficiency

- **Canvas.** The canvas is sized to its CSS box × `devicePixelRatio`, so it stays sharp on high-density screens. Colors come from the theme's CSS variables, and a `MutationObserver` on `data-theme` re-reads them when the theme changes.
- **When it runs.** The animation (`requestAnimationFrame`) runs only while the lab is **playing** and **on screen**, which is checked with `IntersectionObserver`. Browsers also stop the animation in hidden tabs. Each frame produces at most 0.1 s of samples, so returning to the tab doesn't create a burst.
- **Reduced motion.** With `prefers-reduced-motion`, the lab starts paused. Pressing Play starts it.
- **Accessibility.** The status is a polite live region, and the canvas's `aria-label` includes the current diagnosis.

---

## 7. Command palette

`Ctrl+K` / `⌘K` (or the ⌘ header button) opens a modal `<dialog>` that searches every action on the site.

- **Building the list.** `paletteCommands()` creates the actions each time the palette opens, based on the current state:
  - the theme action names the theme it switches *to*;
  - "Sign out (Sara)" appears only when someone is signed in;
  - the current project level is not offered;
  - hidden sections are not offered as destinations;
  - the Lab actions depend on whether the Lab is running.
- **Fuzzy matching.** `fuzzyScore(query, text)` requires every query letter to appear in order. It adds 3 for each letter that follows the previous one directly, otherwise 1, plus 2 at the start of a word, and takes off a tiny amount per character so shorter labels win ties. Labels and hidden keywords are both searched (keywords score slightly lower), so "fahrenheit" finds "Show temperatures in °F".
- **Recent actions.** The last three are stored in the state store (`recentCommands`) and shown first under "Recent" when the search is empty.
- **Accessibility (WAI-ARIA combobox pattern).** The input has `role="combobox"` and `aria-activedescendant`; the list is a `listbox` of `option`s with `aria-selected`. Arrow keys move and wrap around, Enter runs, and Escape closes (native to `<dialog>`).
- **Running an action.** The dialog closes first, then the action runs, so actions that move focus (like going to a section, which focuses its heading) land on the page.

---

## 8. Offline support and deployment

### 8.1 Service worker (`sw.js`)

| Event | What happens |
| --- | --- |
| `install` | Saves the core files (page, CSS, JS, manifest, icons, illustrations) in a cache named `portfolio-v1`, then takes over at once (`skipWaiting`) |
| `activate` | Deletes caches from older versions, then controls open pages (`clients.claim`) |
| `fetch` (same-origin GET) | **Network first.** A good response is returned and saved. If the network fails, the saved copy is used; a page that was never saved falls back to `index.html`. |
| `fetch` (other origins) | Not handled. API requests go straight to the network, because the page keeps its own timestamped copies and explains when data is old. |

**Why network-first.** Serving cached files first is faster. But right after a deploy, it could pair new HTML with the old `script.js` for one visit, and new elements would have no code behind them. Network-first keeps the HTML, CSS, and JS in step. The browser's normal HTTP cache still makes repeat visits fast.

**Registration** happens after the page's `load` event, so it never competes with the first paint, and only on `http(s)` pages, because service workers can't run on `file://`.

### 8.2 Installable app

`manifest.webmanifest` sets the name, `start_url`, `scope` (`./`, so it works in the GitHub Pages sub-folder), `display: standalone`, and colors. It lists 192 px and 512 px icons plus a maskable icon with a safe-zone margin. `apple-touch-icon.png` covers iOS.

The `<head>` script adds the manifest link only over http(s). Otherwise, opening `index.html` as a file made Chrome log a blocked request (the tests caught this).

### 8.3 Deployment details

- **GitHub Pages** serves `main` from the root folder over HTTPS.
- **`404.html`** is self-contained (inline styles that follow the device's light or dark setting, and absolute links home). GitHub Pages serves it for missing addresses at any depth, where relative links would break.
- **Metadata:** a canonical URL, plus Open Graph and Twitter-card tags with a 1200×630 preview image (79 KB, 128-color PNG).
- **Updating files:** after changing the core file list in `sw.js`, bump `VERSION` so returning visitors drop the old cache.

---

## 9. Features carried over from Assignment 2

These are unchanged except where noted. Full details are in the Assignment 2 documentation.

- **Theme.** Applied before the first paint, with a View Transitions cross-fade. *New:* three choices (light, dark, system), and no cross-fade in hidden tabs, because the browser would abort it.
- **Navigation.** A collapsible menu on phones and the current section highlighted with `IntersectionObserver`.
- **Greeting and Dhahran clock.** *New:* the greeting includes the visitor's name.
- **About tabs.** The WAI-ARIA tabs pattern with a roving tabindex. *New:* the first indicator measurement waits one frame (see §11).
- **Contact form base.** Inline validation, drafts, a success message, and copying the email address.
- **Motion.** Scroll reveals and hover effects, with everything respecting `prefers-reduced-motion`.

---

## 10. Data and storage

Every `localStorage` and `sessionStorage` access goes through `createSafeStorage`, which catches the errors some private windows throw. If storage is blocked, the site keeps working in memory.

| Key | Where | Value | Cleared by |
| --- | --- | --- | --- |
| `portfolio-theme` | local | `light` / `dark` (missing = system) | Choosing "Match my device"; Reset |
| `portfolio-visitor-name` | local | text, 2–30 letters | Sign out; Reset |
| `portfolio-hidden-sections` | local | JSON array of ids | Turning sections back on; Reset |
| `portfolio-project-view` | local | `beginner` / `advanced` | Choosing "Everyone"; Reset |
| `portfolio-temp-unit` | local | `fahrenheit` (missing = °C) | Choosing °C; Reset |
| `portfolio-github-forks` | local | `true` | Turning forks off; Reset |
| `portfolio-visits` | local | integer | Reset |
| `portfolio-github-repos` | local | `{ savedAt, data: repos[] }` | Replaced on the next load |
| `portfolio-weather` | local | `{ savedAt, data: reading }` | Replaced on the next load |
| `portfolio-contact-draft` | local | `{ name, email, topic, company, message }` | Discard draft; Clear the form |
| `portfolio-recent-commands` | local | JSON array of up to 3 command ids | Reset |
| `portfolio-visit-counted` | session | `"1"` | Closing the tab |

The service worker also keeps a **Cache Storage** cache, `portfolio-v1`, holding copies of the site's own files (never API responses). A new `VERSION` deletes the old cache.

---

## 11. Performance

### 11.1 Measured results

Lighthouse 12, run on a local server:

| Run | Performance | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- |
| Mobile, after adding the Lab, before fixing | 91–96 | 1.2 s | 2.3–3.4 s | 10–130 ms | 0.002 |
| Mobile, final (3 runs) | **99, 99, 96** | 1.2–1.8 s | **2.1–2.3 s** | 0–130 ms | **0.002** |
| Desktop, final | **100** | 0.3 s | 0.5 s | 0 ms | 0.004 |

Accessibility, Best Practices, and SEO scored 100 in every run. The 96 run came from a slower moment on the test machine; its first paint was also slower.

### 11.2 The largest paint, explained

The LCP element must be **visible** when it is painted. The hero headline used a fade-in that starts at opacity 0, so browsers never counted it. In Assignment 3, Lighthouse therefore timed the small "AE." logo instead (1.9 s), which made the page look faster than it was.

In Assignment 4, the weather text, which arrives after an API call, became the largest visible text, and LCP rose to 3.2 s (performance 91). Two changes fixed it:

1. **No fade on the headline.** The headline and intro now **slide up without fading** (`@keyframes slide-up`), so the headline counts from its first frame. LCP is 2.1 s, and the element is the real `h1`.
2. **No movement from the greeting.** Once the headline was visible early, a new layout shift appeared (CLS 0.037). The greeting was filled in by script, and on phones it made the line above the headline wrap. The HTML now starts with "Hello", and on phones the greeting has its own line, so filling it in can't move the headline (CLS 0.002).

### 11.3 Other measures

| Measure | Benefit |
| --- | --- |
| No frameworks, libraries, or web fonts | Nothing extra to download or parse |
| The Lab animates only when on screen and playing | No CPU use while the visitor reads other sections |
| Goertzel for 3 frequencies, ring buffer | About 3,000 operations per analysis; no allocation per frame |
| One shared 1-second ticker, paused in hidden tabs | No background CPU or battery use |
| API caches (GitHub 30 min, weather 15 min) | Repeat visits render instantly without network requests |
| GitHub called only near its section | No request for visitors who never scroll there, or who hide it |
| Measurements wait for an animation frame | No forced layout during start-up (fixed in Assignment 3) |
| Reserved weather-card height | No layout shift when the data arrives |
| Service worker registered after `load` | Never delays the first paint |
| SVG illustrations, WebP screenshots, compact PNG icons | 7 KB of illustrations; icons 1–11 KB each |

**Left as is on purpose:**

- The code is not minified, so markers can read it.
- GitHub Pages compresses files but sets short cache headers, which the site can't change.

---

## 12. Compatibility

### 12.1 Tested

`npm run test:browsers` (Playwright) runs the same checks in each browser at desktop size and on a phone-sized touch screen. The APIs are simulated, so only the browser varies. A separate check, using the real network, confirms that the service worker registers.

| Browser | Engine | Version | Desktop | Phone | Service worker |
| --- | --- | --- | --- | --- | --- |
| Chrome | Chromium | 157 | 17/17 | 18/18 | ✅ |
| Edge | Chromium | 158 | 17/17 | 18/18 | ✅ |
| Firefox | Gecko | 159 | 17/17 | 18/18 | ✅ |
| WebKit | WebKit (Safari) | 27.2 | 17/17 | 18/18 | ✅ |

The checks cover:

- horizontal overflow;
- both APIs;
- the countdown;
- the theme being remembered;
- the Personalize dialog with an Arabic name;
- the project level with date sorting;
- **the Lab detecting a fault and drawing on the canvas**;
- **the command palette running an action**;
- the contact form rules;
- the phone menu;
- no JavaScript errors.

**Two issues found while testing:**

- Playwright can't simulate API requests that a service worker sends in WebKit, so the simulated-API runs block service workers. They are tested separately.
- WebKit once failed to start on a busy machine, so each browser launch is retried once.

### 12.2 Features used, and fallbacks

| Feature | Used for | Fallback |
| --- | --- | --- |
| Service worker, Cache API | Offline support | The site works online as before |
| Web app manifest | Installing the site | A normal website |
| `<dialog>` + `showModal()` | Personalize and the command palette | Their buttons stay hidden |
| Canvas 2D, `requestAnimationFrame` | The Lab | The Lab is hidden without JavaScript |
| `IntersectionObserver` | Lab pausing, reveals, lazy GitHub request | The Lab runs and content loads immediately |
| `MutationObserver` | Lab colors follow the theme | Supported by all browsers tested |
| Unicode property escapes (`\p{L}`) | Name check | Supported by all browsers tested |
| `Intl` APIs, `AbortController`, `storage` event | Dates, timeouts, sync across tabs | Supported by all browsers tested |
| View Transitions API | Theme cross-fade | Instant switch |
| `navigator.clipboard` | Copy actions | Hidden `textarea` + `execCommand("copy")` |

---

## 13. Accessibility

New parts follow the same rules as Assignment 2. Lighthouse Accessibility scores 100.

- **The Personalize dialog** uses a native modal `<dialog>`, labeled by its heading. Focus is trapped while it is open and returns to the button when it closes. Escape closes it.
- **Radio groups** (level, temperature unit, and theme) are real radio inputs styled as pills, so the arrow keys work and the focus ring is visible.
- **Timers** use `role="timer"`, which screen readers don't announce on every tick. The countdown has real spaces between its units, so it is read as "7d 19h 25m", not "7d19h25m". The tests caught this.
- **The level message** is an `aria-live="polite"` region, so changing the level is announced.
- **The email suggestion** is linked to the field with `aria-describedby`. Each checklist item has visually hidden text ("Name: done" or "Company: still needed").
- **Keyboard:** the keyboard test tabs through the whole page at 1280 px and 390 px. Every stop must be on screen and show a focus ring.
- **Command palette** *(A4)*: follows the WAI-ARIA combobox pattern (see §7). Going to a section moves focus to its heading, and the header button announces its shortcut with `aria-keyshortcuts`.
- **Lab** *(A4)*: the fault choices are radio buttons, and severity is a labeled range input with a live `<output>`. The diagnosis is announced through a polite live region, and the canvas's text alternative includes the current diagnosis. With reduced motion, the Lab starts paused.

---

## 14. Security and privacy

- **No HTML injection.** API data and anything a visitor types are always inserted with `textContent` (through `createElement`). The only `innerHTML` calls insert fixed icon markup written in the code, such as the weather icons.
- **Validated input.** Every saved value is checked before use, so a value planted in `localStorage` (for example, a "name" of `<script>`) is ignored.
- **Safe links.** Repository links must start with `https://github.com/`. Links that open a new tab use `rel="noopener noreferrer"`.
- **Offline cache** *(A4)*: the service worker handles only the site's own GET requests. API responses never go into its cache, and it saves only successful responses.
- **No secrets and no tracking.** Neither API needs a key. There are no cookies or analytics, and preferences stay in the visitor's browser. Signing in only stores a first name locally; nothing is sent anywhere.

---

## 15. Testing and tooling

### 15.1 In-page suites (`npm test`): 250 checks in 14 suites

| Suite | Checks | Covers |
| --- | --- | --- |
| `lab.test.js` *(new)* | 27 | Every fault diagnosed and timed, warnings, the 0.5 s confirmation, pause button, pausing off screen, reduced motion, phone layout, no JavaScript |
| `palette.test.js` *(new)* | 27 | Ctrl+K from anywhere, fuzzy ranking, keyword matches, arrow keys with wrap-around, ARIA state, Enter and click, actions that adapt, recent actions, hidden sections, phone |
| `pwa.test.js` *(new)* | 18 | Manifest and icons, service worker control, a full offline reload, offline and online notices, no errors on `file://`, the 404 page, social metadata |
| `state`, `levels`, `weather`, `timers`, `form-rules` (Assignment 3) | 114 | The state store, project levels, the weather API, the timers, and the form rules |
| `projects`, `github`, `contact`, `about`, `keyboard`, `motion` (Assignment 2) | 64 | Updated for the new features (for example, the sections were renumbered) |

`pwa.test.js` starts its own server that behaves like GitHub Pages (it serves `404.html` for missing files), because service workers need `http://`.

### 15.2 Cross-browser (`npm run test:browsers`): 144 checks

See §12.1.

### 15.3 Presentation tooling

| Command | What it does |
| --- | --- |
| `npm run slides` | Prints `presentation/slides.html` to `slides.pdf` (1280×720 pages) with headless Chrome |
| `npm run demo-video` | Plays a scripted, captioned walkthrough of the **live site** in Chrome with Playwright, records it, and encodes it as H.264 MP4 with ffmpeg. It first waits for live weather, pressing Try again if needed, because the first take caught a brief Open-Meteo outage. |

### 15.4 Bugs found in Assignment 4

| Found by | Problem | Fix |
| --- | --- | --- |
| Screenshot review | Injecting a fault while the Lab was paused changed the score but not the status (the 0.5 s confirmation never finished) | Paused changes are reported at once |
| `levels`, `state`, `motion` suites | Opened as a file, Chrome blocked the manifest request and logged an error | Add the manifest link only over http(s) |
| Lighthouse | Mobile performance 91–96: the headline was invisible when measured, so the weather text became the LCP | The headline slides in without fading |
| Lighthouse | A layout shift of 0.037, exposed by that fix | The greeting has a fixed position on phones |
| Cross-browser run | Simulated APIs were bypassed in WebKit once the service worker was in control | Block service workers in the simulated runs; test the worker separately |
| Code review | The portfolio card called the code "hand-written" | Reworded, because the code was written with AI assistance |

---

## 16. Known limitations and next steps

- **No backend.** The contact form opens the visitor's email app, and "sign in" is only a name stored on the device. Next steps: a serverless form endpoint, and real accounts if they are ever needed.
- **The Lab is simulated.** Next step: stream real data from my senior-design rig over MQTT on WebSockets, and run the same detector on it.
- **Approximate dates.** Project dates are accurate to the month. The countdown targets the start of December 2026, my expected graduation month.
- **GitHub's rate limit** is per network. On a busy shared network it may be reached; the site explains this and shows any cached copy.
- **Safari itself** was not tested; WebKit, its engine, was tested on Windows. A check on a real iPhone or Mac would complete the picture.
- **Planned:** an Arabic version with a right-to-left layout, and a page for each project with photos and results.
