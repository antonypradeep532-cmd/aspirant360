/*
 * Aspirant360 - timer.js
 * ----------------------
 * The focus timer keeps its own state in App.data.timer. Because it stores an
 * absolute "endAt" timestamp, it stays accurate even if you change sections,
 * refresh the page, or switch tabs for a while.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;
  var tickHandle = null;

  var MODES = [
    { id: "pomodoro", label: "Pomodoro", minutes: 25, caption: "25 min" },
    { id: "deep", label: "Deep Focus", minutes: 50, caption: "50 min" },
    { id: "custom", label: "Custom", minutes: 25, caption: "You choose" }
  ];

  /** Seconds left right now, calculated from the saved end timestamp. */
  function remainingSeconds() {
    var timer = App.data.timer;
    if (timer.isRunning && timer.endAt) {
      return Math.max(0, Math.ceil((Number(timer.endAt) - Date.now()) / 1000));
    }
    return utils.clamp(timer.remainingSec, 0, timer.durationSec);
  }

  /** Only completed sessions are counted here. */
  function todayFocusSeconds() {
    var today = utils.todayISO();
    return utils.sum(
      App.data.sessions.filter(function (session) {
        return utils.datePart(session.completedAt) === today;
      }),
      function (session) {
        return session.durationSec;
      }
    );
  }

  function subjectOptions() {
    var subjects = [
      "General Studies",
      "Quantitative Aptitude",
      "Reasoning",
      "English",
      "Current Affairs",
      "Tamil",
      "Mathematics",
      "Science",
      "History",
      "Polity"
    ];
    var syllabus = App.data.syllabus[App.data.settings.examId] || [];
    syllabus.forEach(function (topic) {
      if (topic.subject && subjects.indexOf(topic.subject) === -1) {
        subjects.push(topic.subject);
      }
    });
    return subjects;
  }

  function renderSessions(container) {
    var sessions = App.data.sessions
      .slice()
      .sort(function (a, b) {
        return new Date(b.completedAt) - new Date(a.completedAt);
      })
      .slice(0, 6);

    if (!sessions.length) {
      return (
        '<div class="empty-state empty-state--compact">' +
        utils.icon("timer") +
        "<strong>No completed sessions yet</strong>" +
        "<p>Finish a focus session and it will appear here automatically.</p>" +
        "</div>"
      );
    }

    return (
      '<div class="list-stack">' +
      sessions
        .map(function (session) {
          var date = utils.datePart(session.completedAt);
          return (
            '<div class="list-row">' +
              '<span class="list-icon list-icon--indigo">' + utils.icon("check") + "</span>" +
              '<div class="list-main"><strong>' + utils.escapeHtml(session.subject || "Study session") + "</strong>" +
              '<span>' + utils.escapeHtml(session.mode || "Focus") + " · " + utils.formatShortDate(date) + "</span></div>" +
              '<span class="pill pill--success">' + utils.formatMinutes((Number(session.durationSec) || 0) / 60) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function render(container) {
    var timer = App.data.timer;
    var options = subjectOptions();

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Protect your focus</p><h1>Study Timer</h1>' +
        '<p class="muted">Complete a session to add it to your study history and analytics.</p></div>' +
        '<button class="btn btn-ghost" type="button" data-nav="settings">' + utils.icon("bell") + " Desktop alerts</button>" +
      "</div>" +

      '<div class="timer-layout">' +
        '<section class="card timer-card">' +
          '<div class="card-heading"><div><h2>Focus session</h2><p class="muted">Stay with one subject until the timer finishes.</p></div>' +
            '<span class="badge badge--soft" id="timerStatus">Ready</span></div>' +
          '<div class="timer-ring" id="timerRing">' +
            '<div class="timer-ring-inner">' +
              '<span class="timer-time" id="timerDisplay">25:00</span>' +
              '<span class="timer-caption" id="timerCaption">Pomodoro · 25 minutes</span>' +
            "</div>" +
          "</div>" +
          '<div class="timer-controls">' +
            '<button class="btn btn-primary" type="button" id="timerStart">' + utils.icon("play") + " Start</button>" +
            '<button class="btn btn-secondary" type="button" id="timerPause">' + utils.icon("pause") + " Pause</button>" +
            '<button class="btn btn-secondary" type="button" id="timerResume">' + utils.icon("play") + " Resume</button>" +
            '<button class="btn btn-ghost" type="button" id="timerReset">' + utils.icon("reset") + " Reset</button>" +
          "</div>" +
          '<p class="muted small center">Tip: you can switch sections while the timer keeps running.</p>' +
        "</section>" +

        '<div class="timer-side">' +
          '<section class="card">' +
            '<div class="card-heading"><div><h2>Session setup</h2><p class="muted">Choose a mode and subject.</p></div></div>' +
            '<div class="mode-grid">' +
              MODES
                .map(function (mode) {
                  return (
                    '<button type="button" class="mode-card' + (timer.mode === mode.id ? " is-selected" : "") + '" data-mode="' + mode.id + '">' +
                      "<strong>" + mode.label + "</strong><span>" + mode.caption + "</span>" +
                    "</button>"
                  );
                })
                .join("") +
            "</div>" +
            '<div class="form-field" id="customWrap"' + (timer.mode === "custom" ? "" : " hidden") + ">" +
              '<label class="field-label" for="customMinutes">Custom duration (minutes)</label>' +
              '<div class="inline-form"><input class="field-control" type="number" id="customMinutes" min="1" max="480" step="1" value="' + Math.max(1, Math.round(timer.durationSec / 60)) + '">' +
              '<button class="btn btn-secondary" type="button" id="setCustom">Set</button></div>' +
              '<small class="field-hint">Choose between 1 and 480 minutes.</small>' +
            "</div>" +
            '<div class="form-field"><label class="field-label" for="timerSubject">Subject</label>' +
              '<select class="field-control" id="timerSubject">' +
              options
                .map(function (subject) {
                  return (
                    '<option value="' + utils.escapeHtml(subject) + '"' +
                    (subject === timer.subject ? " selected" : "") +
                    ">" + utils.escapeHtml(subject) + "</option>"
                  );
                })
                .join("") +
              "</select></div>" +
          "</section>" +

          '<section class="card stat-card-grid">' +
            '<div class="mini-stat"><span>Today\'s focus</span><strong id="todayFocus">' + utils.formatMinutes(todayFocusSeconds() / 60) + "</strong></div>" +
            '<div class="mini-stat"><span>Sessions finished</span><strong>' + App.data.sessions.length + "</strong></div>" +
          "</section>" +
        "</div>" +
      "</div>" +

      '<section class="card">' +
        '<div class="card-heading"><div><h2>Recent completed sessions</h2><p class="muted">Only finished sessions are recorded.</p></div></div>' +
        renderSessions(container) +
      "</section>";

    // Event listeners are attached to elements in THIS render only.
    $$("[data-mode]", container).forEach(function (button) {
      button.addEventListener("click", function () {
        setMode(button.getAttribute("data-mode"));
      });
    });

    $("#setCustom", container).addEventListener("click", function () {
      if (App.data.timer.isRunning) {
        App.toast("Pause the timer before changing the duration.", "error");
        return;
      }
      var value = Number($("#customMinutes", container).value);
      if (!isFinite(value) || value < 1 || value > 480) {
        App.toast("Custom duration must be between 1 and 480 minutes.", "error");
        return;
      }
      App.data.timer.mode = "custom";
      App.data.timer.durationSec = Math.round(value * 60);
      App.data.timer.remainingSec = App.data.timer.durationSec;
      App.Storage.save(App.data);
      App.renderActive();
      App.toast("Custom duration set to " + value + " minutes.");
    });

    $("#timerSubject", container).addEventListener("change", function (event) {
      App.data.timer.subject = event.target.value;
      App.Storage.save(App.data);
    });

    $("#timerStart", container).addEventListener("click", start);
    $("#timerPause", container).addEventListener("click", pause);
    $("#timerResume", container).addEventListener("click", resume);
    $("#timerReset", container).addEventListener("click", reset);

    updateUI();
  }

  function setMode(modeId) {
    var timer = App.data.timer;
    if (timer.isRunning) {
      App.toast("Pause the timer before changing mode.", "error");
      return;
    }
    var mode = MODES.filter(function (item) {
      return item.id === modeId;
    })[0];
    if (!mode) return;

    timer.mode = mode.id;
    timer.durationSec = mode.minutes * 60;
    timer.remainingSec = timer.durationSec;
    timer.endAt = null;
    App.Storage.save(App.data);
    App.renderActive();
  }

  function start() {
    var timer = App.data.timer;
    if (timer.isRunning) return;
    if (remainingSeconds() <= 0) timer.remainingSec = timer.durationSec;

    timer.sessionId = utils.uid("session");
    timer.startedAt = new Date().toISOString();
    timer.endAt = Date.now() + remainingSeconds() * 1000;
    timer.isRunning = true;
    App.Storage.save(App.data);
    updateUI();
    App.toast("Focus session started. You can switch sections safely.");
  }

  function pause() {
    var timer = App.data.timer;
    if (!timer.isRunning) return;
    timer.remainingSec = remainingSeconds();
    timer.endAt = null;
    timer.isRunning = false;
    App.Storage.save(App.data);
    updateUI();
    App.toast("Timer paused.");
  }

  function resume() {
    var timer = App.data.timer;
    if (timer.isRunning || timer.remainingSec <= 0) return;
    timer.endAt = Date.now() + timer.remainingSec * 1000;
    timer.isRunning = true;
    App.Storage.save(App.data);
    updateUI();
    App.toast("Timer resumed.");
  }

  function reset() {
    var timer = App.data.timer;
    timer.isRunning = false;
    timer.endAt = null;
    timer.remainingSec = timer.durationSec;
    timer.startedAt = null;
    timer.sessionId = null;
    App.Storage.save(App.data);
    updateUI();
    App.toast("Timer reset.");
  }

  function completeSession() {
    var timer = App.data.timer;
    var completedSeconds = timer.durationSec;

    // Stop first, so a slow tick cannot save the same session twice.
    timer.isRunning = false;
    timer.endAt = null;
    timer.remainingSec = 0;

    App.data.sessions.push({
      id: timer.sessionId || utils.uid("session"),
      subject: timer.subject || "General Studies",
      durationSec: completedSeconds,
      mode: timer.mode,
      startedAt: timer.startedAt || new Date().toISOString(),
      completedAt: new Date().toISOString()
    });

    // Get the timer ready for the next session.
    timer.remainingSec = timer.durationSec;
    timer.startedAt = null;
    timer.sessionId = null;

    App.Storage.save(App.data);
    App.notify("Focus session complete!", utils.formatMinutes(completedSeconds / 60) + " of " + timer.subject + " logged.");
    App.toast("Session complete! " + utils.formatMinutes(completedSeconds / 60) + " added to your history.");
    App.renderActive();
    App.updateMiniTimer();
  }

  /** Runs every half second. Updates only small pieces of the current screen. */
  function tick() {
    var timer = App.data.timer;
    if (!timer.isRunning) return;
    var remaining = remainingSeconds();
    timer.remainingSec = remaining;
    updateUI();
    if (remaining <= 0) completeSession();
  }

  /** Update text/buttons/styles without rebuilding the whole screen. */
  function updateUI() {
    var timer = App.data.timer;
    var remaining = remainingSeconds();
    var progress = timer.durationSec
      ? utils.clamp(((timer.durationSec - remaining) / timer.durationSec) * 100, 0, 100)
      : 0;

    var display = utils.$("#timerDisplay");
    if (display) display.textContent = utils.formatSeconds(remaining);

    var ring = utils.$("#timerRing");
    if (ring) ring.style.setProperty("--progress", progress + "%");

    var status = utils.$("#timerStatus");
    if (status) status.textContent = timer.isRunning ? "Running" : remaining > 0 && remaining < timer.durationSec ? "Paused" : "Ready";

    var caption = utils.$("#timerCaption");
    if (caption) {
      var mode = MODES.filter(function (item) {
        return item.id === timer.mode;
      })[0];
      caption.textContent = (mode ? mode.label : "Focus") + " · " + utils.formatMinutes(timer.durationSec / 60);
    }

    var buttons = {
      "#timerStart": !timer.isRunning,
      "#timerPause": timer.isRunning,
      "#timerResume": !timer.isRunning && remaining > 0 && remaining < timer.durationSec,
      "#timerReset": remaining < timer.durationSec || timer.isRunning
    };
    Object.keys(buttons).forEach(function (selector) {
      var button = utils.$(selector);
      if (button) button.hidden = !buttons[selector];
    });

    var customWrap = utils.$("#customWrap");
    if (customWrap) customWrap.hidden = timer.mode !== "custom";

    var todayFocus = utils.$("#todayFocus");
    if (todayFocus) todayFocus.textContent = utils.formatMinutes(todayFocusSeconds() / 60);

    App.updateMiniTimer();
  }

  function init() {
    if (tickHandle !== null) return; // one interval for the whole app lifetime
    tickHandle = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) tick(); // catch up immediately after returning to the tab
    });
  }

  App.registerModule("timer", {
    render: render,
    init: init
  });
})();
