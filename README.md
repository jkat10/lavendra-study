# Lavendra — Study Management App

A minimal, serene, pastel lavender, pink, and white study management application built for competitive exam aspirants — designed for **Android phone**, **iPad**, and **Windows laptop**.

**Live Web App (Installable PWA):** https://jkat10.github.io/lavendra-study/  
**Latest App Downloads (APK, Windows, iPad):** https://github.com/jkat10/lavendra-study/releases/tag/v1.0.0

---

## Features (9 Modules)
1. **Dashboard** — Greeting, editable exam countdown, study KPIs, live priority tasks, mini 60/10 timer, revisions due, weekly bar chart, and 7-day rhythm strip.
2. **Daily Study Planner** — Date navigation, Morning/Afternoon/Evening timeline & priority views, filters, move-to-tomorrow, and one-click timer launch.
3. **Pomodoro Timer (60/10)** — Default 60 min Deep Focus / 10 min Soft Break (+ `50/10`, `25/5`, Custom), timestamp-accurate persistence, chimes, optional soft rain sound, and live header pill.
4. **Subject-wise Syllabus Tracker** — Switchable exam templates (`UPSC CSE`, `JEE Main & Adv`, `NEET UG`, `CAT MBA`), expandable accordions, status cycling, notes, and auto-revision queueing.
5. **Revision Management (R1–R3)** — 1st, 2nd, and 3rd spaced revision tracking with customizable intervals (`+3 / +7 / +21` days default), overdue badges, and confidence ratings.
6. **Mock Test Score Tracker** — Score progression line chart, accuracy & percentile KPIs, subject breakdowns, and mistake analysis notes.
7. **MCQ Practice Section** — 42 curated exam questions with explanations, Instant Practice & Exam modes, negative marking presets, keyboard shortcuts (`1–4`/`A–D`, `←`/`→`, `B`), bookmarking, wrong-answer review, and custom question creation.
8. **Study Analytics & Charts** — Interactive pastel SVG charts (`7` / `14` / `30` days), subject distribution donut, mock trend curve, R1–R3 revision funnel, MCQ accuracy bars, 90-day consistency heatmap, and smart insights.
9. **Daily Goals & Streaks** — Active & best streaks, rest-day streak protection, 30-day mosaic calendar, daily hour target slider, auto-tracked goals, reflection journal, and milestone badges.

All progress saves locally for privacy and **100% offline use**, with **Backup / Restore JSON** in the sidebar to move data between devices.

---

## Install on Every Device

### Android Phone
- **Direct App:** Download **`Lavendra-Jotsna.apk`** from the [v1.0.0 Release](https://github.com/jkat10/lavendra-study/releases/tag/v1.0.0), tap to install (enable *"Install unknown apps"* if prompted).
- **Or Chrome PWA:** Open https://jkat10.github.io/lavendra-study/ in Chrome → **⋮ → Install app / Add to Home screen**.

### iPad / iPhone (Safari)
1. Open https://jkat10.github.io/lavendra-study/ in **Safari**.
2. Tap the **Share** button → **Add to Home Screen** → **Add**.
3. Launches full-screen offline with the custom lotus icon and iPad safe-area support.

*(A Capacitor Xcode project is also included in `ios/` / `Lavendra-iPad-Xcode.zip` for native builds on a Mac.)*

### Windows Laptop
- **Edge / Chrome PWA (Recommended):** Open https://jkat10.github.io/lavendra-study/ → click the **Install app** icon in the address bar (pins to Start Menu & Taskbar).
- **Offline Shortcut:** Download `Lavendra-Windows-App.zip` from Releases, unzip, and double-click **`Create-Desktop-Shortcut.bat`**.
- **Electron `.exe` build:** Inside `desktop/`, run `npm install && npm run build:win` on Windows.

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Build production PWA bundle into dist/
```

Built with **Vite**, **Vanilla CSS**, modular **ES JavaScript**, custom **SVG charts**, **Web Audio API**, **Service Worker**, and native **Android WebView (SDK 35)**.
