/*
 * Aspirant360 - analytics.js
 * --------------------------
 * Every number here is derived from recorded sessions, goals and mock tests.
 * If you have not recorded anything, the app says so instead of inventing data.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;

  function sessionsOn(iso) {
    return App.data.sessions.filter(function (session) {
      return utils.datePart(session.completedAt) === iso;
    });
  }

  function minutesOn(iso) {
    return utils.sum(sessionsOn(iso), function (session) {
      return Number(session.durationSec) / 60;
    });
  }

  function lastSevenDays() {
    var today = utils.todayISO();
    var days = [];
    for (var offset = 6; offset >= 0; offset -= 1) {
      var iso = utils.addDaysISO(today, -offset);
      days.push({ iso: iso, label: utils.formatShortDate(iso), minutes: Math.round(minutesOn(iso)) });
    }
    return days;
  }

  function currentMonthMinutes() {
    var now = new Date();
    var start = utils.dateISO(new Date(now.getFullYear(), now.getMonth(), 1));
    var today = utils.todayISO();
    return utils.sum(
      App.data.sessions.filter(function (session) {
        var day = utils.datePart(session.completedAt);
        return day >= start && day <= today;
      }),
      function (session) {
        return Number(session.durationSec) / 60;
      }
    );
  }

  function subjectTotals() {
    var totals = {};
    App.data.sessions.forEach(function (session) {
      var subject = session.subject || "General Studies";
      totals[subject] = (totals[subject] || 0) + Number(session.durationSec) / 60;
    });
    return Object.keys(totals)
      .map(function (subject) {
        return { subject: subject, minutes: Math.round(totals[subject]) };
      })
      .sort(function (a, b) {
        return b.minutes - a.minutes;
      });
  }

  function consistencyDays() {
    var today = utils.todayISO();
    var days = [];
    for (var offset = 27; offset >= 0; offset -= 1) {
      var iso = utils.addDaysISO(today, -offset);
      days.push({ iso: iso, minutes: minutesOn(iso) });
    }
    return days;
  }

  function goalCompletion() {
    var all = App.data.goals.length;
    var done = App.data.goals.filter(function (goal) {
      return !!goal.completed;
    }).length;
    return { all: all, done: done, percent: all ? Math.round((done / all) * 100) : 0 };
  }

  function mockAccuracy(test) {
    var total = Number(test.totalQuestions) || 0;
    return total ? utils.clamp((Number(test.correct) / total) * 100, 0, 100) : 0;
  }

  function renderBarChart(days, className) {
    var max = Math.max.apply(null, days.map(function (day) {
      return day.minutes;
    }).concat([1]));
    if (!utils.sum(days, function (day) { return day.minutes; })) {
      return '<div class="empty-state empty-state--compact">' + utils.icon("chart") +
        "<strong>No study time recorded yet</strong><p>Complete a focus session to build this chart.</p></div>";
    }
    return (
      '<div class="bar-chart">' +
      days.map(function (day) {
        var height = Math.max(2, (day.minutes / max) * 100);
        return (
          '<div class="bar-column"><span class="bar-value">' + (day.minutes ? day.minutes + "m" : "") + "</span>" +
            '<div class="bar-track"><div class="bar-fill ' + (className || "") + '" style="height:' + height.toFixed(1) + '%"></div></div>' +
            "<span>" + utils.escapeHtml(day.label) + "</span></div>"
        );
      }).join("") +
      "</div>"
    );
  }

  function render(container) {
    var todayMinutes = Math.round(minutesOn(utils.todayISO()));
    var week = lastSevenDays();
    var weekMinutes = utils.sum(week, function (day) { return day.minutes; });
    var monthMinutes = Math.round(currentMonthMinutes());
    var subjects = subjectTotals();
    var maxSubject = subjects.length ? subjects[0].minutes : 0;
    var consistency = consistencyDays();
    var activeDays = consistency.filter(function (day) { return day.minutes > 0; }).length;
    var consistencyPercent = Math.round((activeDays / consistency.length) * 100);
    var goals = goalCompletion();
    var mocks = App.data.mocktests;
    var avgAccuracy = mocks.length ? utils.sum(mocks, mockAccuracy) / mocks.length : 0;
    var bestAccuracy = mocks.length ? Math.max.apply(null, mocks.map(mockAccuracy)) : 0;

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Facts from your own work</p><h1>Study Analytics</h1>' +
        '<p class="muted">Built only from completed sessions, goals and saved mock results.</p></div>' +
        '<button class="btn btn-ghost" type="button" data-nav="timer">' + utils.icon("play") + " Start a session</button>" +
      "</div>" +

      '<div class="stat-row">' +
        '<div class="card mini-stat"><span>Today</span><strong>' + utils.formatMinutes(todayMinutes) + "</strong></div>" +
        '<div class="card mini-stat"><span>Last 7 days</span><strong>' + utils.formatMinutes(weekMinutes) + "</strong></div>" +
        '<div class="card mini-stat"><span>This month</span><strong>' + utils.formatMinutes(monthMinutes) + "</strong></div>" +
        '<div class="card mini-stat"><span>Active days / 28</span><strong>' + activeDays + "</strong></div>" +
      "</div>" +

      '<div class="analytics-grid">' +
        '<section class="card"><div class="card-heading"><div><h2>Daily study hours</h2>' +
          '<p class="muted">Last 7 days of completed focus sessions.</p></div></div>' + renderBarChart(week) + "</section>" +

        '<section class="card"><div class="card-heading"><div><h2>Goal completion rate</h2>' +
          '<p class="muted">Across all recorded daily goals.</p></div></div>' +
          '<div class="donut" style="--progress:' + goals.percent + '%"><div class="donut-inner"><strong>' + goals.percent + "%</strong><span>complete</span></div></div>" +
          '<div class="progress-stats"><span><strong>' + goals.done + "</strong> completed</span><span><strong>" +
            (goals.all - goals.done) + "</strong> pending</span></div>" +
          (goals.all ? "" : '<p class="muted small center">Add daily goals to see this rate.</p>') +
        "</section>" +

        '<section class="card span-2"><div class="card-heading"><div><h2>Subject-wise study time</h2>' +
          '<p class="muted">Where your focus minutes went.</p></div></div>' +
          (subjects.length
            ? '<div class="horizontal-bars">' + subjects.slice(0, 8).map(function (item) {
                return (
                  '<div class="horizontal-bar"><div class="horizontal-bar-top"><span>' + utils.escapeHtml(item.subject) + "</span>" +
                    "<strong>" + utils.formatMinutes(item.minutes) + "</strong></div>" +
                    '<div class="progress"><div class="progress-fill" style="width:' +
                    ((item.minutes / maxSubject) * 100).toFixed(1) + '%"></div></div></div>'
                );
              }).join("") + "</div>"
            : '<div class="empty-state empty-state--compact">' + utils.icon("timer") +
              "<strong>No subject data yet</strong><p>Finish a session with a subject selected.</p></div>") +
        "</section>" +

        '<section class="card"><div class="card-heading"><div><h2>Study consistency</h2>' +
          '<p class="muted">Each square is one day in the last 28 days.</p></div></div>' +
          '<div class="heatmap">' + consistency.map(function (day) {
            var level = day.minutes === 0 ? 0 : day.minutes < 60 ? 1 : day.minutes < 120 ? 2 : 3;
            return '<span class="heat-cell heat-' + level + '" title="' + utils.formatDate(day.iso) + ": " +
              utils.formatMinutes(day.minutes) + '"></span>';
          }).join("") + "</div>" +
          '<p class="muted small">' + consistencyPercent + "% of the last 28 days had at least one session.</p>" +
        "</section>" +

        '<section class="card"><div class="card-heading"><div><h2>Mock test performance</h2>' +
          '<p class="muted">Accuracy from saved attempts.</p></div></div>' +
          (mocks.length
            ? '<div class="progress-stats"><span><strong>' + avgAccuracy.toFixed(1) + "%</strong> average</span>" +
              '<span><strong>' + bestAccuracy.toFixed(1) + "%</strong> best</span></div>" +
              '<div class="progress"><div class="progress-fill progress-fill--green" style="width:' + avgAccuracy.toFixed(1) + '%"></div></div>' +
              '<button class="text-link" type="button" data-nav="mocktests">View all results ' + utils.icon("arrow") + "</button>"
            : '<div class="empty-state empty-state--compact">' + utils.icon("clip") +
              "<strong>No mock tests yet</strong><p>Record a result to see performance.</p></div>") +
        "</section>" +
      "</div>";
  }

  App.registerModule("analytics", {
    render: render
  });
})();
