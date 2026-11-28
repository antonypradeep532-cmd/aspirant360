/*
 * Aspirant360 - dashboard.js
 * --------------------------
 * The dashboard does not store its own numbers. Every card is calculated from
 * the sessions, goals, timetable and settings you already recorded.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;

  /** Minutes studied on each of the last seven days (oldest first). */
  function weeklyMinutes() {
    var today = utils.todayISO();
    var days = [];
    for (var offset = 6; offset >= 0; offset -= 1) {
      var iso = utils.addDaysISO(today, -offset);
      var minutes = utils.sum(
        App.data.sessions.filter(function (session) {
          return utils.datePart(session.completedAt) === iso;
        }),
        function (session) {
          return Number(session.durationSec) / 60;
        }
      );
      days.push({
        iso: iso,
        label: utils.parseISODate(iso).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3),
        minutes: Math.round(minutes)
      });
    }
    return days;
  }

  /** Consecutive days with at least one completed focus session. */
  function currentStreak() {
    var studied = {};
    App.data.sessions.forEach(function (session) {
      studied[utils.datePart(session.completedAt)] = true;
    });

    var cursor = utils.todayISO();
    if (!studied[cursor]) cursor = utils.addDaysISO(cursor, -1); // today is not over yet

    var streak = 0;
    while (studied[cursor]) {
      streak += 1;
      cursor = utils.addDaysISO(cursor, -1);
    }
    return streak;
  }

  function countdownText() {
    var examDate = App.data.settings.examDate;
    if (!examDate || !utils.isValidDate(examDate)) return "Set a date";
    var days = utils.daysBetween(utils.todayISO(), examDate);
    if (days > 0) return days + (days === 1 ? " day" : " days");
    if (days === 0) return "Today";
    return "Date passed";
  }

  function renderWeeklyChart() {
    var days = weeklyMinutes();
    var max = Math.max.apply(null, days.map(function (day) {
      return day.minutes;
    }).concat([Number(App.data.settings.dailyTargetMinutes) || 120, 1]));

    return (
      '<div class="bar-chart">' +
      days
        .map(function (day) {
          var height = Math.max(2, (day.minutes / max) * 100);
          var isToday = day.iso === utils.todayISO();
          return (
            '<div class="bar-column' + (isToday ? " is-today" : "") + '">' +
              '<span class="bar-value">' + (day.minutes ? day.minutes + "m" : "") + "</span>" +
              '<div class="bar-track"><div class="bar-fill" style="height:' + height.toFixed(1) + '%"></div></div>' +
              "<span>" + utils.escapeHtml(day.label) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderTodayTimetable() {
    var today = utils.todayISO();
    var items = App.data.timetable
      .filter(function (item) {
        return item.date === today;
      })
      .sort(function (a, b) {
        return String(a.time).localeCompare(String(b.time));
      })
      .slice(0, 4);

    if (!items.length) {
      return (
        '<div class="empty-state empty-state--compact">' +
          utils.icon("calendar") +
          "<strong>No classes planned today</strong>" +
          "<p>Add a schedule block to structure your day.</p>" +
          '<button class="btn btn-small btn-primary" type="button" data-nav="timetable">Open timetable</button>' +
        "</div>"
      );
    }

    return (
      '<div class="list-stack">' +
      items
        .map(function (item) {
          return (
            '<div class="list-row">' +
              '<span class="time-badge">' + utils.escapeHtml(item.time) + "</span>" +
              '<div class="list-main"><strong>' + utils.escapeHtml(item.subject) + "</strong>" +
              "<span>" + utils.escapeHtml(item.description || "Study block") + "</span></div>" +
              '<span class="pill ' + (item.completed ? "pill--success" : "pill--muted") + '">' +
                (item.completed ? "Done" : utils.formatMinutes(item.durationMin)) +
              "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderRecentSessions() {
    var sessions = App.data.sessions
      .slice()
      .sort(function (a, b) {
        return new Date(b.completedAt) - new Date(a.completedAt);
      })
      .slice(0, 4);

    if (!sessions.length) {
      return (
        '<div class="empty-state empty-state--compact">' +
          utils.icon("timer") +
          "<strong>Your study history starts here</strong>" +
          "<p>Complete one focus session to see it listed.</p>" +
          '<button class="btn btn-small btn-primary" type="button" data-nav="timer">Start focusing</button>' +
        "</div>"
      );
    }

    return (
      '<div class="list-stack">' +
      sessions
        .map(function (session) {
          return (
            '<div class="list-row">' +
              '<span class="list-icon list-icon--indigo">' + utils.icon("check") + "</span>" +
              '<div class="list-main"><strong>' + utils.escapeHtml(session.subject) + "</strong>" +
              "<span>" + utils.formatShortDate(utils.datePart(session.completedAt)) + " · " + utils.escapeHtml(session.mode || "Focus") + "</span></div>" +
              '<span class="pill pill--success">' + utils.formatMinutes((Number(session.durationSec) || 0) / 60) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function render(container) {
    var today = utils.todayISO();
    var settings = App.data.settings;
    var todaySeconds = utils.sum(
      App.data.sessions.filter(function (session) {
        return utils.datePart(session.completedAt) === today;
      }),
      function (session) {
        return session.durationSec;
      }
    );
    var todayMinutes = Math.round(todaySeconds / 60);
    var target = Number(settings.dailyTargetMinutes) || 120;
    var targetPercent = utils.clamp((todayMinutes / target) * 100, 0, 100);

    var goals = App.data.goals.filter(function (goal) {
      return goal.date === today;
    });
    var completedGoals = goals.filter(function (goal) {
      return !!goal.completed;
    }).length;
    var pendingGoals = goals.length - completedGoals;
    var streak = currentStreak();
    var examLabel = utils.getExamLabel(settings.examId);

    container.innerHTML =
      '<div class="dashboard-grid">' +

        '<section class="card hero-card span-2">' +
          '<div class="hero-content">' +
            '<span class="hero-kicker">' + utils.icon("spark") + " Your preparation command centre</span>" +
            '<h1>' + utils.escapeHtml(utils.greeting()) + ', ' + utils.escapeHtml(settings.displayName || "Aspirant") + '!</h1>' +
            '<p>Small, consistent steps beat last-minute crashes. Here is where you stand today.</p>' +
            '<div class="hero-actions">' +
              '<button class="btn btn-primary" type="button" data-nav="timer">' + utils.icon("play") + " Start a session</button>" +
              '<button class="btn btn-ghost-light" type="button" data-nav="syllabus">' + utils.icon("syllabus") + " Track syllabus</button>" +
            "</div>" +
          "</div>" +
          '<div class="hero-side">' +
            '<div class="countdown-box"><span>Target exam</span><strong>' + utils.escapeHtml(examLabel) + "</strong></div>" +
            '<div class="countdown-number">' + utils.escapeHtml(countdownText()) + "</div>" +
            '<small>' + (settings.examDate && utils.isValidDate(settings.examDate)
              ? "Exam on " + utils.formatDate(settings.examDate)
              : "Add your exam date in Settings") + "</small>" +
          "</div>" +
        "</section>" +

        '<section class="card metric-card">' +
          '<div class="metric-top"><span>Today\'s study time</span><span class="metric-icon metric-icon--indigo">' + utils.icon("timer") + "</span></div>" +
          '<strong class="metric-value">' + utils.formatMinutes(todayMinutes) + "</strong>" +
          '<p class="muted small">Target: ' + utils.formatMinutes(target) + "</p>" +
          '<div class="progress"><div class="progress-fill" style="width:' + targetPercent.toFixed(1) + '%"></div></div>' +
          '<small class="muted">' + Math.round(targetPercent) + "% of daily target</small>" +
        "</section>" +

        '<section class="card metric-card">' +
          '<div class="metric-top"><span>Goals today</span><span class="metric-icon metric-icon--green">' + utils.icon("target") + "</span></div>" +
          '<strong class="metric-value">' + completedGoals + " / " + goals.length + "</strong>" +
          '<p class="muted small">' + pendingGoals + " pending</p>" +
          '<div class="progress"><div class="progress-fill progress-fill--green" style="width:' +
            (goals.length ? ((completedGoals / goals.length) * 100).toFixed(1) : 0) + '%"></div></div>' +
          '<button class="text-link" type="button" data-nav="goals">Manage goals ' + utils.icon("arrow") + "</button>" +
        "</section>" +

        '<section class="card metric-card">' +
          '<div class="metric-top"><span>Current streak</span><span class="metric-icon metric-icon--orange">' + utils.icon("revision") + "</span></div>" +
          '<strong class="metric-value">' + streak + (streak === 1 ? " day" : " days") + "</strong>" +
          '<p class="muted small">Consecutive days with a finished session</p>' +
          '<div class="streak-dots">' +
            [6, 5, 4, 3, 2, 1, 0]
              .map(function (offset) {
                var iso = utils.addDaysISO(today, -offset);
                var active = App.data.sessions.some(function (session) {
                  return utils.datePart(session.completedAt) === iso;
                });
                return '<span class="streak-dot' + (active ? " is-active" : "") + '" title="' + utils.formatShortDate(iso) + '"></span>';
              })
              .join("") +
          "</div>" +
        "</section>" +

        '<section class="card chart-card span-2">' +
          '<div class="card-heading"><div><h2>Weekly study progress</h2><p class="muted">Minutes logged from completed sessions.</p></div>' +
            '<button class="text-link" type="button" data-nav="analytics">Full analytics ' + utils.icon("arrow") + "</button></div>" +
          renderWeeklyChart() +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Today\'s timetable</h2><p class="muted">Your planned blocks for ' + utils.formatShortDate(today) + ".</p></div></div>" +
          renderTodayTimetable() +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Recent sessions</h2><p class="muted">Latest completed focus work.</p></div></div>' +
          renderRecentSessions() +
        "</section>" +

      "</div>";
  }

  App.registerModule("dashboard", {
    render: render
  });
})();
