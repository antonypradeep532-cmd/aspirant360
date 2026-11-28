# Aspirant360

Aspirant360 is a responsive, single-page study management app for competitive exam aspirants. It is built with HTML5, CSS3 and plain JavaScript (ES6+). There is no framework, no backend and no build step.

All data is saved in your browser's `localStorage`. The app works by opening `index.html`, but using a local web server (VS Code Live Server) is recommended because some browsers restrict storage on `file://` pages.

---

## 1. How to run

### Option A: VS Code Live Server (recommended)

1. Open the `aspirant360` folder in VS Code.
2. Install the **Live Server** extension if you do not already have it.
3. Right-click `index.html` and choose **Open with Live Server**.
4. The app opens in your browser at an address such as `http://127.0.0.1:5500/index.html`.

### Option B: Double-click `index.html`

1. Open Windows Explorer.
2. Go to the `aspirant360` folder.
3. Double-click `index.html`.

If your browser blocks localStorage for local files, use Option A. The app will still run, but changes may not survive a refresh.

### Option C: Python local server

If Python is installed, run this inside the `aspirant360` folder:

```powershell
python -m http.server 8000
```

Then open <http://127.0.0.1:8000/index.html>.

---

## 2. Project structure

```text
aspirant360/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── timer.js
│   ├── dashboard.js
│   ├── timetable.js
│   ├── goals.js
│   ├── syllabus.js
│   ├── revision.js
│   ├── mocktests.js
│   ├── analytics.js
│   ├── notes.js
│   └── storage.js
└── README.md
```

`index.html` loads the scripts in this order:

1. `storage.js`
2. `app.js`
3. All feature modules

Why this order? `storage.js` creates the shared `Aspirant360` object, `app.js` adds shared helpers and starts the app after the page is ready, and the feature files register their screens into that object. We use classic scripts instead of ES modules so double-clicking `index.html` works.

---

## 3. What each JavaScript file does (beginner explanation)

### `js/storage.js`

This is the data layer. It contains the default data shape and functions such as `load()`, `save()`, `exportToFile()`, `importFromFile()` and `clear()`. It also repairs incomplete or edited JSON so a bad backup cannot crash the app.

### `js/app.js`

This is the control centre.

- Defines the exam list and navigation list.
- Provides shared helpers such as `escapeHtml`, `dateISO`, `formatMinutes` and `uid`.
- Handles SPA navigation: clicking a nav item replaces the content inside `<main>` without reloading the page.
- Provides the reusable modal form, toast messages, theme handling and the sidebar.
- Contains the Settings screen because settings affect the whole app.

### `js/timer.js`

Runs the Pomodoro / Deep Focus / custom timer. It saves an absolute `endAt` timestamp, so the countdown stays correct when you switch sections or refresh the page. A session is added to history **only when the countdown reaches zero**.

### `js/dashboard.js`

Calculates and displays the welcome message, exam countdown, today's study time, daily target, goals, streak, weekly chart, recent sessions and today's timetable. It stores nothing of its own.

### `js/timetable.js`

Adds, edits, deletes and completes dated study blocks. You can view any date, with today shown by default.

### `js/goals.js`

Manages daily study goals, completion toggles, a completion percentage and pending/completed lists.

### `js/syllabus.js`

Keeps a separate topic list for every target exam. Starter topics are inserted once per exam and can be edited or deleted. Topics can be Not Started, Studying or Completed.

### `js/revision.js`

Stores revision topics and their next revision date. When you mark a revision done, the next date moves forward using 1, 3, 7, 14 and 30 day intervals.

### `js/mocktests.js`

Records mock test results. It validates that correct + wrong + unattempted equals the total number of questions, calculates accuracy, and compares the latest test with earlier tests.

### `js/analytics.js`

Calculates daily/weekly/monthly study time, subject-wise time, a 28-day consistency heatmap, goal completion rate and mock test performance. No values are invented; empty states are shown when data is missing.

### `js/notes.js`

Provides searchable notes and a quick task list with filters.

---

## 4. Completed features

- All 18 target exams: TNPSC, SSC, RRB, TNTET, CTET and TNUSRB options.
- Ten working SPA sections with dynamic content switching and no page reloads.
- Responsive sidebar (drawer on tablets/phones), bento-style cards and soft gradients.
- Automatic system theme detection, manual light/dark toggle and saved theme choice.
- Accurate focus timer with Pomodoro (25 min), Deep Focus (50 min), custom duration, start/pause/resume/reset, subject selection, in-app completion toast and optional desktop notification.
- Completed sessions saved automatically; incomplete sessions are not recorded.
- Timetable with date/time, subject, duration, description, edit, delete and completion.
- Daily goals with duration targets, completion percentage and pending/completed lists.
- Exam-specific editable syllabus with sample topics, three statuses, filters and progress.
- Spaced revision manager with due-today list and automatic next dates.
- Mock test tracker with validation, accuracy, trend chart, averages and improvement.
- Analytics calculated from real recorded data only.
- Notes with search, edit/delete, and tasks with filters and completion.
- LocalStorage persistence, JSON export, JSON import and confirmed data clear.
- Form validation, empty states and no fake analytics values.
- One global timer interval and guarded delegated listeners to prevent duplicate handlers.

---

## 5. How to use the app

1. Open **Settings** first and choose your exam, exam date, name and daily study target.
2. Use **Study Timer** for a focus session. Choose a subject and press Start.
3. Add study blocks in **My Timetable** and small targets in **Daily Goals**.
4. Open **Syllabus Tracker** to see editable starter topics for your chosen exam.
5. Add difficult topics to **Revision Manager**.
6. Record each mock test in **Mock Test Tracker**.
7. Review **Study Analytics** after a few days of real data.
8. Use **Settings → Export JSON** regularly to keep a backup.

---

## 6. Limitations

- V1 has no backend, login or cloud sync. Data stays in one browser profile.
- localStorage can be disabled or cleared by browser privacy settings. Export a backup if the data matters.
- Some browsers treat `file://` storage differently. Live Server is the safest way to run the app.
- Desktop notifications need browser permission and are enabled only from Settings.
- The syllabus sample is a starter list, not an official complete syllabus. Edit it to match your notification/exam pattern.
- If the browser is closed after a timer has already finished but before the completion tick runs, that session is not recorded. Keeping the tab open lets the app log it.
- Charts are intentionally simple CSS bars/dots to avoid external libraries.

---

## 7. Data storage key

The app saves one JSON object in localStorage under:

```text
aspirant360.data.v1
```

You can inspect it in browser developer tools under **Application → Local Storage**, but editing it manually is not recommended. Use Export and Import instead.
