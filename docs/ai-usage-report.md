# AI Usage Report — Assignment 4

I built this final assignment with an AI coding agent, **Claude Code**. I gave it the brief and asked it to complete every requirement. It:

- planned the work;
- wrote the code, tests, presentation materials, and documents;
- checked everything with automated tests, Lighthouse, and four browser engines.

I decided the scope and approved publishing.

This report covers the tools and how they were used, what helped and what was hard, what I learned, and how the output was checked and corrected. Every AI conversation and artifact is listed in the [usage log](#8-usage-log). The full conversation and the intermediate artifacts are in the AI Evidence ZIP on Blackboard. **AI use for the presentation is declared in [section 6](#6-ai-used-for-the-presentation).**

## Contents

1. [Tools used and use cases](#1-tools-used-and-use-cases)
2. [How the work was done](#2-how-the-work-was-done)
3. [Benefits and challenges](#3-benefits-and-challenges)
4. [Problems found and fixed](#4-problems-found-and-fixed)
5. [Learning outcomes](#5-learning-outcomes)
6. [AI used for the presentation](#6-ai-used-for-the-presentation)
7. [Responsible use and modifications](#7-responsible-use-and-modifications)
8. [Usage log](#8-usage-log)
9. [AI evidence](#9-ai-evidence)
10. [Declaration](#10-declaration)

---

## 1. Tools used and use cases

| Tool | Model | How it was used |
| --- | --- | --- |
| **Claude Code** (Anthropic), VS Code extension | Claude Opus 5.5 | The only AI tool used. Its work covered:<ul><li>**Planning:** choosing the Assignment 4 features.</li><li>**Code:** the Lab (signal model, Goertzel analysis, diagnosis rules), the command palette, offline support and the installable app, the 404 page, and the social metadata.</li><li>**Debugging:** fixing what the tests and Lighthouse found.</li><li>**Tests:** three new test suites and updated cross-browser checks.</li><li>**Presentation:** the slides, the speaker script, and the script that records the demo video.</li><li>**Documents:** the README, the technical documentation, and this report.</li></ul> |

The work was checked with tools that are not AI:

- **Puppeteer** (in-page tests in Chrome);
- **Playwright** (Chrome, Edge, Firefox, and WebKit, plus the demo-video recording);
- **Lighthouse 12**;
- **ffmpeg** (video encoding);
- **Git** (one branch per feature).

The same Claude Code conversation was also used for Assignment 3. Its Assignment 4 part starts on 2026-11-28, with my message giving the Assignment 4 brief.

---

## 2. How the work was done

1. **Brief.** I pasted the Assignment 4 brief and asked Claude Code to do it. It started from an unchanged copy of my Assignment 3 repository (commit `50a4bf9`), so `git diff` shows everything new.
2. **Choosing the innovation.** The brief asks for something "uniquely you". The AI suggested a feature tied to my senior design (a mechanical-health digital twin): a browser simulation where visitors break a motor and a detector explains the fault. A command palette and offline support were added for "professional quality".
3. **One branch per feature,** each with the same loop:
   1. write the code;
   2. write a test suite;
   3. look at screenshots;
   4. fix what is wrong;
   5. run **all** suites;
   6. commit with an `Assisted-by:` line and merge.

   ```text
   feature/twin-lab → feature/command-palette → feature/pwa
   → test/cross-browser-a4 → docs/presentation → docs/assignment-4
   ```

4. **Measure, then fix.** Lighthouse was run after the new features. It showed a drop, and the fixes were measured again (section 4).
5. **Publish, then present.** The site was published to GitHub Pages first, so the demo video could be recorded from the real live site.

---

## 3. Benefits and challenges

### Benefits

- **Building something I couldn't have done alone in time.** The Lab combines a signal model, the Goertzel algorithm, rule-based diagnosis, and canvas rendering. With AI, it was built, tuned, and tested in one session.
- **Proof instead of claims.** Every feature has its own tests: 250 in-page checks and 144 cross-browser checks. Every number on the slides and in the documents comes from a real run.
- **Presentation support.** The AI produced the slides as editable HTML (rebuilt into the PDF with one command), a timed script, and a captioned demo video recorded automatically from the live site.

### Challenges and limitations

- **First versions had bugs.** Section 4 lists the real bugs. Each was caught by a test, a screenshot, or Lighthouse, not by reading the code.
- **Hidden measurement problems.** The most interesting one came from Assignment 3: Lighthouse's "largest paint" had been timing the logo, because the headline was invisible during its fade-in. The new features exposed this. Fixing it meant understanding how browsers choose the LCP element, not just changing numbers.
- **Test tools have limits.** In WebKit, Playwright can't simulate API requests that a service worker sends. This first looked like a site bug.
- **Outside services fail.** The first recording of the demo video caught a brief outage of the weather API. The site handled it correctly, but the recorder had to be changed to wait for live data.
- **Understanding is my responsibility.** The code is AI-generated, so I must be able to explain it. The technical documentation explains each part (for example, §6 explains the Lab's math), and I reviewed it for that reason.

---

## 4. Problems found and fixed

| # | Problem | How it was caught | Fix |
| --- | --- | --- | --- |
| 1 | Bearing-wear faults reached only "warning" even at 100% severity | Measuring every fault at 4 severities before the UI was built | Stronger impacts and a recalibrated threshold. All faults: healthy at 10%, warning at 30%, fault from 60%. |
| 2 | While the Lab was paused, injecting a fault changed the score but not the status | Screenshot review | Paused changes skip the 0.5 s confirmation and report at once |
| 3 | Opened as a file, Chrome blocked the manifest request and logged an error | Three test suites reported page errors | The manifest link is added only over http(s) |
| 4 | Mobile performance fell to 91–96: the late weather text became the "largest paint" because the headline faded in from opacity 0 | Lighthouse, three runs | The headline slides in without fading (LCP 2.1 s, score 99) |
| 5 | Fixing #4 exposed a layout shift (CLS 0.037): the greeting made the line above the headline wrap on phones | Lighthouse | "Hello" in the HTML, and the greeting gets its own line on phones (CLS 0.002) |
| 6 | The portfolio card called the code "hand-written", which isn't accurate with AI assistance | Review of the page text | Reworded to "plain HTML, CSS, and JavaScript" |
| 7 | A stale link to the Assignment 3 repository | Review | Updated to this repository |

**Bugs in the tests (not the site):**

- The palette test assumed a light system theme, but headless Chrome reports dark. The test now sets the theme.
- An `aria-selected` check matched the About tabs too. It is now limited to the palette.
- An offline test expected an error, but the site correctly showed a weather reading saved minutes earlier. The test now checks both cases.
- WebKit's simulated APIs were bypassed by the service worker. Those runs now block service workers, and the worker has its own check.

---

## 5. Learning outcomes

- **Signal processing in the browser.** RMS, crest factor, and why impacts raise the crest factor more than the RMS. Why Goertzel beats a full FFT when only a few frequencies matter. Why a one-second window puts 25, 50, and 75 Hz on exact frequency bins.
- **Debouncing a decision.** Waiting for a diagnosis to hold for 0.5 s is the same idea as debouncing a button, applied to a decision instead of a key press.
- **How Lighthouse measures.** The LCP element must be visible, so a fade-in from opacity 0 hides the real headline. Fixing one metric (LCP) can reveal another problem (CLS).
- **Service workers.** The install, activate, and fetch lifecycle, and why network-first is safer than cache-first for a site that is updated often (no new HTML with old JavaScript).
- **The accessible combobox pattern.** `aria-activedescendant`, which keeps focus in the input while arrow keys move through the list.
- **Working with AI.** The AI is fastest when nothing counts until it is proven. Reading why each test failed mattered: in this assignment, as in the last, several failures were the tests themselves.

---

## 6. AI used for the presentation

As the brief requires, here is all AI use for the presentation:

| Material | AI use | What I do |
| --- | --- | --- |
| `presentation/slides.pdf` (and `slides.html`) | Content, layout, and design drafted by Claude Code. The numbers come from real test and Lighthouse runs. | Review the slides and present them |
| `presentation/script.md` | Speaker script drafted by Claude Code | Adapt it to my own words and present it |
| `presentation/demo-video.mp4` | Recorded automatically by a Playwright script written by Claude Code, with captions, from the live site. **No AI voice-over and no AI-generated images or video**: it is a screen recording of the real site. | — |
| Recorded presentation (5–7 min) | **No AI voice or AI video.** I present it myself, in my own voice. | Record it myself |

---

## 7. Responsible use and modifications

- **How AI output was reviewed and improved.**
  - Nothing was accepted on trust.
  - Each feature had to pass its own new suite and all earlier suites before merging.
  - The Lab's detector was tuned against measured results at every fault and severity.
  - The performance fixes were accepted only after Lighthouse confirmed them in repeated runs.
  - The screenshots of every new feature were reviewed at desktop and phone sizes.
- **My own changes.** I did not edit the generated code by hand. My contributions were:
  - the brief and the scope;
  - the request to complete every requirement;
  - approval to publish;
  - reviewing the finished work and the documents.
- **Accuracy and honesty.**
  - The Lab says clearly that it is a simplified simulation, not my senior-design project's real model or data.
  - No results, dates, or skills were invented.
  - The project dates are the approximate ones I gave in Assignment 3.
  - The documents report the weak runs (Lighthouse 96, the earlier 91) as well as the good ones, and explain that Assignment 3's LCP figure was timing the wrong element.
  - "Hand-written" was removed from the site because it was not accurate.
- **Privacy and safety.**
  - No passwords, tokens, or private data were shared with the AI.
  - The APIs need no keys.
  - Visitor data stays in the visitor's browser.
  - The test and video data use made-up names ("Sara", "Example Labs").
  - The AI never deleted files outside the project. A clean-up command that the tool's safety check blocked was not retried.
- **Academic integrity.** All AI use is declared:
  - in this report;
  - in the README summary;
  - with `Assisted-by:` on every AI-assisted commit;
  - in the evidence ZIP, which contains the complete, unedited conversation.

---

## 8. Usage log

One row per AI conversation (`C`) and per AI-generated artifact (`A`). `git show <commit>` shows each change as the AI produced it.

| ID | Tool (model) | Date | Purpose | Files affected | What you changed and how you verified it |
|----|--------------|------|---------|----------------|------------------------------------------|
| C01 | Claude Code (Claude Opus 5.5), VS Code extension | 2026-11-28 | The whole of Assignment 4: planning, the Lab, the palette, offline support, tests, performance, cross-browser checks, presentation materials, documentation, publishing, and the evidence ZIP. This is session `98e4bb6e-81ba-4dc1-bae6-3e40448da738`, which also holds Assignment 3; Assignment 4 starts at my message with the Assignment 4 brief. | All files in the repository | I gave the brief and asked for every requirement to be completed, and approved creating the public repository and GitHub Pages. Verification for each artifact is listed below. |
| A01 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Lab: digital twin simulator — `8bf0487` | `index.html`, `css/styles.css`, `js/script.js`, `tests/lab.test.js` | No manual edits. Verified by measuring the detector at every fault and severity, by `lab.test.js` (27 checks), and by desktop and phone screenshots. Bugs 1 and 2 were found and fixed before the commit. |
| A02 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Command palette — `bfd7817` | `index.html`, `css/styles.css`, `js/script.js`, `tests/palette.test.js` | No manual edits. Verified by `palette.test.js` (27 checks) and the full suite (232 checks at that point). |
| A03 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Offline support, installable app, 404 page, social metadata, LCP and CLS fixes — `d65f3a4` | `sw.js`, `manifest.webmanifest`, `404.html`, `assets/images/*.png`, `index.html`, `css/styles.css`, `js/script.js`, `tests/pwa.test.js` | No manual edits. Verified by `pwa.test.js` (18 checks, including a full reload with the network off), the full suite (250 checks), and Lighthouse before and after (mobile 91–96, then 99). Bugs 3–5 were fixed. |
| A04 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Cross-browser checks for the new features — `a462c5a` | `tests/cross-browser.js`, `index.html` | No manual edits. Verified by running it: 144 of 144 checks in Chrome, Edge, Firefox, and WebKit, and the service worker registering in all four. |
| A05 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Presentation: slides, speaker script, demo-video recorder and video — `91d687f` | `presentation/*`, `tests/make-slides.js`, `tests/record-demo.js`, `tests/package.json` | No manual edits yet. Verified by rendering every slide and reviewing it, by checking that each number matches a real run, and by reviewing frames across the video. One slide claim was corrected (9 bugs, not 11), and one card was reworded to stay accurate ("won't flicker"). |
| A06 | Claude Code (Claude Opus 5.5) | 2026-11-28 | README, technical documentation, this report, and refreshed screenshots (commit on `docs/assignment-4`) | `README.md`, `docs/*`, removed unused `presentation/images/*` | Every figure comes from a run in this session. Links checked by a script. I reviewed the documents. |
| A07 | Claude Code (Claude Opus 5.5) | 2026-11-28 | AI Evidence ZIP and its build script (not in the repository) | `make-ai-evidence-a4.py` and the ZIP, outside the repository | Checked by listing the ZIP's contents and confirming that every line of the transcript is valid JSON. |
| A08 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Publishing: public repository, all branches pushed, GitHub Pages | GitHub repository settings | I approved it. Verified by loading the live site, checking the live weather and GitHub data, and recording the demo video from it. |

---

## 9. AI evidence

The **AI Evidence ZIP**, `202244620-abdullahewidah-assignment4-ai-evidence.zip`, is submitted on Blackboard with the repository link. It is **not** committed to this repository (`.gitignore` excludes it). It contains:

- `conversations/`: the complete, unedited Claude Code session transcript (the original JSONL file), plus a readable Markdown copy;
- `artifacts/`: what the AI produced before any edits. Each commit is a numbered patch, in order, together with a full snapshot of the project after that commit. The large video and PDF files are included in the snapshots as committed.

---

## 10. Declaration

> I declare that this report and the attached evidence document all of my AI use in this assignment, with complete and unedited conversations, and that I understand and can explain all the code I submitted. I understand that undeclared AI use or a false declaration will be treated as plagiarism according to KFUPM regulations.

| | |
| --- | --- |
| **Name** | Abdullah Mohammed Ewidah |
| **Student ID** | 202244620 |
| **Date** | 2026-11-28 |
