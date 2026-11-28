# Presentation script (about 6½ minutes)

A suggested script for the recorded presentation. Each part matches a slide in `slides.pdf`, and the times follow the assignment's structure.

- **Before recording:** open the live site in a second tab so the demo runs live: https://abooodi123.github.io/202244620-abdullahewidah-assignment4/
- **If the live demo fails during recording:** `demo-video.mp4` shows the same walkthrough with captions, so you can play it instead.

| Part | Slides | Time |
| --- | --- | --- |
| Introduction | 1–3 | 1:00 |
| Technical demonstration | 4–8 | 3:30 |
| Technical deep dive | 9–11 | 1:30 |
| Conclusion | 12 | 0:40 |
| **Total** | | **≈ 6:40** |

---

## 1. Introduction (1:00)

**Slide 1: title (0:10)**
> Hi, I'm Abdullah Ewidah, a computer engineering student at KFUPM. This is my personal web application for SWE 363: my portfolio, now a finished product.

**Slide 2: overview and motivation (0:30)**
> The goal was one place that shows what I can build. A CV can *list* projects, but a website can *demonstrate* them. My senior design is a digital twin that watches a machine's vibration, so I wanted visitors to actually try that idea, not just read about it. It's built with plain HTML, CSS, and JavaScript, with no frameworks.

**Slide 3: the journey (0:20)**
> The site grew across four assignments: a static page, then interactive features, then advanced logic, and now the polished app. Each assignment started from an unchanged copy of the last one, so the Git history shows exactly what each step added.

## 2. Technical demonstration (3:30)

**Slide 4: features (0:20)**
> Here's what a visitor can do. I'll show the most interesting parts live.

**Live demo (switch to the browser) (2:20)**
1. **Hero (0:15):** "The greeting follows your time of day. Under my local time is live Dhahran weather from the Open-Meteo API." Click **°F**.
2. **Command palette (0:25):** Press **Ctrl+K** and type `dark`, then Enter. "Every action on the site is one search away, with fuzzy matching and arrow keys. Actions adapt: 'Sign out' only appears when you're signed in."
3. **Projects (0:25):** Choose **Beginner**. "Beginners get plain-language explanations; advanced readers get the technical highlights opened." Sort by **Newest first**.
4. **Lab (0:45):** Inject **Imbalance**. "The signal is a simulated motor at 1,000 samples per second. The detector measures RMS, crest factor, and the vibration at 1, 2, and 3 times the shaft speed with the Goertzel algorithm. It explains the cause and how quickly it noticed." Then try **Bearing wear**, and point at the spikes and the crest factor.
5. **Sign in (0:15):** Person icon → type your name → **Sign in**. "Now it greets me by name and fills the contact form."
6. **Contact form (0:15):** Choose **Internship or job opportunity** and point at the Company field, then type an email ending in `@gmial.com` and point at the suggestion.

**Slide 7: architecture (0:30)**
> Under the hood there's one JavaScript file in layers. At the bottom, safe storage that never crashes. Then shared helpers: a fetch with timeouts and clear error types, an API cache, and one shared timer. Then a small state store: features subscribe to it, so changing a setting updates every part of the page, and even other open tabs. A service worker makes the whole site work offline.

**Slide 8: AI integration (0:20)**
> I built this with Claude Code. My rule was that nothing counted until it was proven: every feature needed its own automated tests, all the old tests had to keep passing, and I checked it with Lighthouse and four browsers. That's 394 checks, and they caught 9 real bugs. All AI use is declared in the report and the commit history.

## 3. Technical deep dive (1:30)

**Slide 9: resolved challenges (0:40)**
> My favourite problem was the invisible headline. My heading faded in from transparent, and browsers ignore invisible elements when measuring load speed, so they timed the late weather text instead and my mobile score dropped. Making the heading slide without fading brought it back to 99. Another one: a simulated clock let me test the December countdown in November, down to the last second.

**Slide 10: unresolved and future work (0:25)**
> Some things aren't done. There's no backend, so the form opens your email app, and sign-in is only a name stored in your browser. The Lab is simulated. Next, I'd like to stream real data from my senior-design rig into it.

**Slide 11: innovation and lessons (0:25)**
> What I learned: measure first, because Lighthouse found problems I couldn't see. Read every failing test, because half of them were wrong tests, not wrong code. And AI is fastest when every claim has to be proven.

## 4. Conclusion (0:40)

**Slide 12**
> In the end: Lighthouse 99 on mobile and 100 on desktop, 100 for accessibility, 394 automated checks passing, and no frameworks. It works offline and installs like an app. Next come live sensor data, a real contact backend, and an Arabic version. Try it at the link, and press Ctrl+K. Thank you.

---

**AI disclosure:** this script was drafted by Claude Code. The course requires declaring AI used for the presentation, so it is listed in `docs/ai-usage-report.md`. Change any wording to your own before recording.
