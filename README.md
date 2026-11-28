# Abdullah Ewidah — Personal Web Application

The finished version of my personal portfolio, built for **SWE 363, Assignment 4: Personal Web Application**. It brings four assignments together into one polished, deployed app. Visitors can:

- explore my embedded-systems, AI, and IoT projects;
- **break a simulated motor in a digital twin lab**;
- do anything on the site from a **Ctrl+K command palette**;
- install it like an app and use it **offline**.

It is written in plain HTML, CSS, and JavaScript, with no frameworks, libraries, or build step.

**Live site:** https://abooodi123.github.io/202244620-abdullahewidah-assignment4/
**Presentation:** [slides (PDF)](presentation/slides.pdf) · [demo video (MP4, 2 min)](presentation/demo-video.mp4) · [speaker script](presentation/script.md)

![The home page in the light theme](docs/screenshots/desktop-light.webp)

---

## Contents

- [Highlights](#highlights)
- [What's new in Assignment 4](#whats-new-in-assignment-4)
- [Run it locally](#run-it-locally)
- [User guide](#user-guide)
- [Project structure](#project-structure)
- [Testing and quality](#testing-and-quality)
- [Performance](#performance)
- [Browser support](#browser-support)
- [Deployment](#deployment)
- [AI use (summary)](#ai-use-summary)
- [Documentation](#documentation)

---

## Highlights

| | |
| --- | --- |
| **Lab: a digital twin in the browser** | A motor's vibration, simulated at 1,000 samples per second. You can inject imbalance, bearing wear, or looseness at any severity. A detector measures RMS, crest factor, and the vibration at 1×, 2×, and 3× the shaft speed (using the Goertzel algorithm). It then explains the cause, scores the machine's health from 0 to 100, and says how quickly it noticed. This is inspired by my senior design project. |
| **Command palette** | **Ctrl+K** (⌘K on a Mac) searches every action on the site: go to a section, change the theme, sign in, break the motor, copy my email address. It uses fuzzy matching and arrow keys, remembers recent actions, and hides actions that don't apply right now. |
| **Two live APIs** | My GitHub repositories and the current Dhahran weather. Each has a cache, a timeout, and a clear message for every kind of failure. |
| **Remembers you** | Sign in with just a name to get a personal greeting. Your theme, project level, temperature unit, and hidden sections are saved in your browser, and every open tab stays in sync. |
| **Smart content** | Projects filter by level, area, and search, and sort by date. The contact form adapts to the topic, fixes email typos, and shows a live checklist. |
| **Production-ready** | Works offline (service worker), can be installed as an app, has a custom 404 page and social previews, scores Lighthouse 99–100, and passes 394 automated checks in four browser engines. |

![The Lab detecting bearing wear in the dark theme](docs/screenshots/lab-dark.webp)

---

## What's new in Assignment 4

The first commit is an unchanged copy of Assignment 3 (`50a4bf9`), so `git diff 50a4bf9` shows everything added in this assignment. Each feature was built on its own branch and merged with `--no-ff`.

| Area | Assignment 3 | Assignment 4 |
| --- | --- | --- |
| Signature feature | — | **Lab:** an interactive digital twin with fault injection and a signal-processing detector |
| Navigation | Menu links | Adds a **command palette** (Ctrl+K) with fuzzy search and recent actions |
| Offline | Needed a connection | **Service worker**: the whole site works offline; installable **web app** |
| Polish | — | Custom **404 page**, social-preview image, canonical URL, app icons |
| Performance | Mobile 100, but the "largest paint" was timing the small logo | Mobile 99–100, now measured on the real headline (LCP 2.1 s, see [Performance](#performance)) |
| Browsers | 4 engines, 116 checks | 4 engines, **144** checks, including the Lab, palette, and service worker |
| Automated checks | 178 in-page | **250** in-page + 144 cross-browser = **394** |
| Presentation | — | Slides (PDF), a timed speaker script, and a captioned demo video |

---

## Run it locally

You only need a modern web browser. Nothing has to be installed.

### Option 1: open the file (quickest)

1. Download the repository: click **Code → Download ZIP** on GitHub and unzip it, or clone it:
   ```bash
   git clone https://github.com/abooodi123/202244620-abdullahewidah-assignment4.git
   cd 202244620-abdullahewidah-assignment4
   ```
2. Double-click `index.html`.

Everything works this way **except offline support and installing the app**: browsers allow service workers only on `http://` or `https://` pages.

### Option 2: a local web server (everything works, including offline)

Run **one** of these in the project folder, then open the address it prints:

```bash
python -m http.server 8000        # then open http://localhost:8000
npx serve .                       # needs Node.js
```

In VS Code you can also right-click `index.html` and choose **Open with Live Server**.

### Good to know

- **Internet:** the weather and GitHub sections need a connection. Offline, each shows a friendly message and the last saved data, and reloads by itself when you reconnect.
- **GitHub's limit:** GitHub allows 60 requests per hour per network without a login. The site caches results for 30 minutes, and if the limit is reached it says when to try again.
- **Privacy:** your name and choices stay in your own browser (`localStorage`) and are never sent anywhere. *Personalize → Reset all preferences* removes them.
- **Contact form:** it opens your email app with a ready-to-send draft. The site has no server.

---

## User guide

| To… | Do this |
| --- | --- |
| **Do anything quickly** | Press **Ctrl+K** (⌘K on a Mac), or click the **⌘** button in the header. Type a few letters ("dark", "lab", "email"), then use **↑ ↓** and **Enter**. |
| **Try the Lab** | Open **Lab** in the menu. Choose a fault, move **Severity**, and watch the health score, the explanation, and the detector log. **Pause** freezes the signal. |
| Sign in so the site greets you | Click the **person icon**, type your first name, and click **Sign in**. No password is needed. |
| Change the theme | Use the sun or moon button, Ctrl+K → "theme", or **Personalize → Theme** (Light, Dark, or Match my device). |
| Hide a section | **Personalize → Show on the page**: the weather card, stats band, or GitHub section. |
| See projects for your level | **Your level → Beginner** (plain-language explanations) or **Advanced** (technical highlights open). |
| Sort projects by date | **Sort → Newest first** or **Oldest first**. Sorting combines with the level, area, and search. |
| Share a filtered view | Copy the address bar, for example `?view=advanced&sort=newest`. |
| Ask about a job or internship | Choose that topic in the contact form; a **Company** field appears. |
| Install the app | In Chrome or Edge, use the install icon in the address bar. On a phone, use **Add to Home Screen**. |
| Use it offline | Visit once while online. After that, the site opens without a connection. |

| Command palette | Projects by level, dark theme |
| --- | --- |
| ![Command palette open with a search](docs/screenshots/palette-light.webp) | ![Projects in the Advanced view](docs/screenshots/projects-dark.webp) |

| Personalize (signed in) | Contact form rules | Phone |
| --- | --- | --- |
| ![Personalize dialog](docs/screenshots/personalize-dark.webp) | ![Company field, email hint, and checklist](docs/screenshots/contact-rules.webp) | ![The home page on a phone](docs/screenshots/mobile-light.webp) |

---

## Project structure

```text
202244620-abdullahewidah-assignment4/
├── index.html                  # The page (readable even without JavaScript)
├── 404.html                    # Self-contained "page not found" for GitHub Pages
├── sw.js                       # Service worker: offline support (network-first)
├── manifest.webmanifest        # Makes the site installable as an app
├── css/
│   └── styles.css              # Design tokens, two themes, components, responsive rules
├── js/
│   └── script.js               # Helpers → state store → one init function per feature
├── assets/
│   └── images/                 # Project illustrations (SVG), app icons, social preview
├── docs/
│   ├── ai-usage-report.md      # AI tools, usage log, and declaration
│   ├── technical-documentation.md
│   └── screenshots/            # Images used in this README (WebP)
├── presentation/
│   ├── slides.pdf              # The presentation (12 slides)
│   ├── slides.html             # Source of slides.pdf (npm run slides)
│   ├── script.md               # Timed speaker script
│   ├── demo-video.mp4          # Captioned 2-minute demo (npm run demo-video)
│   └── images/                 # Screenshots used on the slides
├── tests/                      # Optional automated tests and tools (Node.js)
├── .gitattributes
├── .gitignore
└── README.md
```

`sw.js` and `manifest.webmanifest` sit in the root folder on purpose: a service worker can only control pages in its own folder and below.

---

## Testing and quality

Everything in `tests/` is optional. The website itself needs none of it.

```bash
cd tests
npm install                              # puppeteer-core, Playwright, ffmpeg-static
npm test                                 # 250 in-page checks in 14 suites (Chrome or Edge)
npx playwright install firefox webkit    # one-time download, for the next command
npm run test:browsers                    # 144 checks in Chrome, Edge, Firefox, and WebKit
npm run slides                           # rebuild presentation/slides.pdf
npm run demo-video                       # re-record presentation/demo-video.mp4
```

The three new suites in Assignment 4:

| Suite | Checks | What it proves |
| --- | --- | --- |
| `lab.test.js` | 27 | Each fault is detected, explained, and timed; mild faults are warnings; the detector waits 0.5 s before reporting; pausing (by button, off screen, and for reduced motion); phone layout; hidden without JavaScript |
| `palette.test.js` | 27 | Ctrl+K from anywhere (even a text field), fuzzy ranking, arrow keys with wrap-around, `aria-activedescendant`, Enter and click, actions that adapt, recent actions, hidden sections left out, phone button |
| `pwa.test.js` | 18 | Manifest and icons, service worker control, **the whole site reloading with the network off**, offline and online notices, no errors when opened as a file, the 404 page, social metadata |

The 11 suites carried over from Assignments 2 and 3 still pass: projects, levels, GitHub, weather, contact, form rules, state, timers, about, keyboard, and motion.

---

## Performance

Lighthouse 12, run on a local server:

| | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Mobile (3 runs) | 99, 99, 96 | 100 | 100 | 100 |
| Desktop | 100 | 100 | 100 | 100 |

The two 99 runs had FCP 1.2 s, LCP 2.1 s, TBT 0–10 ms, and CLS 0.002. The 96 run came from a slower moment on the test machine (FCP 1.8 s, TBT 130 ms).

**An honest note about LCP.** In Assignment 3, Lighthouse reported an LCP of 1.9 s, but it was timing the small "AE." logo. The headline faded in from opacity 0, and browsers skip invisible elements when measuring the largest paint. Adding the Lab made the problem visible: the late-arriving weather text became the "largest paint", and mobile performance fell to 91–96. Now:

- the headline slides in without fading, so it is the measured element (LCP 2.1 s);
- the greeting has a fixed position on phones, so filling it in doesn't move the headline (CLS 0.002).

**Other measures:**

- The Lab's animation runs only while the Lab is on screen and the tab is visible.
- One shared timer drives every counter.
- APIs are cached, and GitHub is called only when its section is near the screen.
- The service worker serves repeat visits from its cache only when the network fails.
- Images are SVG and WebP.
- There are no fonts, frameworks, or libraries to download.

Gzip sizes: HTML 10.4 KB, CSS 12.3 KB, JS 31.0 KB.

---

## Browser support

| Browser (engine) | Version | Desktop | Phone size | Service worker |
| --- | --- | --- | --- | --- |
| Google Chrome (Chromium) | 157 | ✅ 17/17 | ✅ 18/18 | ✅ |
| Microsoft Edge (Chromium) | 158 | ✅ 17/17 | ✅ 18/18 | ✅ |
| Mozilla Firefox (Gecko) | 159 | ✅ 17/17 | ✅ 18/18 | ✅ |
| WebKit (Safari's engine) | 27.2 | ✅ 17/17 | ✅ 18/18 | ✅ |

The phone checks used an emulated iPhone 13 for Chromium and WebKit, and a 390 px touch window for Firefox.

These were tested on Windows with Playwright. WebKit is Safari's engine, not Safari itself, so a check on a real iPhone is still recommended.

Newer features have fallbacks:

- Browsers without `<dialog>` don't show the palette or Personalize buttons.
- Without service workers, the site simply needs a connection.
- Without JavaScript, all content stays readable. Only the Lab and the live counters, which need it, are hidden.

---

## Deployment

The site is deployed with **GitHub Pages** from the `main` branch.

To deploy your own copy: **Settings → Pages → Build and deployment → Deploy from a branch → `main`, `/ (root)` → Save**. GitHub then serves `404.html` for any missing address.

After changing the list of files in `sw.js`, bump its `VERSION`, so returning visitors' old caches are cleared.

---

## AI use (summary)

I built this assignment with **Claude Code** (Anthropic, Claude Opus 5.5 model) in VS Code. It:

- wrote the Lab, the palette, offline support, the tests, the slides, the speaker script, the demo-video recorder, and these documents;
- ran every test, Lighthouse, and the cross-browser checks.

I set the goals and approved publishing. The tests found real bugs that were fixed before merging, including:

- a paused Lab that didn't update its status;
- a console error when the site is opened as a file;
- a hidden LCP problem;
- a layout shift.

AI-assisted commits carry an `Assisted-by:` line. The presentation materials (slides, script, and video) were also AI-assisted and are declared.

Details, the usage log, and my declaration are in [docs/ai-usage-report.md](docs/ai-usage-report.md). The full conversation and the intermediate artifacts are in the AI Evidence ZIP on Blackboard, not in this repository.

---

## Documentation

- [Technical documentation](docs/technical-documentation.md): architecture, state, APIs, the Lab's signal processing, the palette, offline support, performance, compatibility, accessibility, security, testing, and limitations.
- [AI usage report](docs/ai-usage-report.md): tools, use cases, benefits and challenges, learning outcomes, responsible use, the usage log, and the declaration.
- [Presentation](presentation/): slides, speaker script, and demo video.

---

© 2026 Abdullah Mohammed Ewidah · Computer Engineering, KFUPM · [LinkedIn](https://www.linkedin.com/in/abdullah-ewidah-0a548b329/) · [GitHub](https://github.com/abooodi123)
