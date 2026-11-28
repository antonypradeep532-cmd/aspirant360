/*
 * Aspirant360 - mocktests.js
 * --------------------------
 * Every accuracy number on this screen is calculated from answers you entered.
 * No sample or placeholder performance data is created.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;

  function accuracyOf(test) {
    var total = Number(test.totalQuestions) || 0;
    if (!total) return 0;
    return utils.clamp((Number(test.correct) / total) * 100, 0, 100);
  }

  function sortedTests() {
    return App.data.mocktests.slice().sort(function (a, b) {
      var dateCompare = String(a.date).localeCompare(String(b.date));
      if (dateCompare !== 0) return dateCompare;
      return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    });
  }

  function examOptions(selected) {
    var options = App.constants.EXAMS.map(function (exam) {
      return exam.label;
    });
    if (selected && options.indexOf(selected) === -1) options.push(selected);
    return options.map(function (label) {
      return { value: label, label: label, selected: label === selected };
    });
  }

  function openEditor(existing) {
    var test = existing || {};
    App.openModal({
      title: existing ? "Edit mock test result" : "Record mock test result",
      description: "Correct + wrong + unattempted must equal the total number of questions.",
      fields: [
        {
          name: "examName",
          label: "Examination",
          type: "select",
          value: test.examName || utils.getExamLabel(App.data.settings.examId),
          options: examOptions(test.examName)
        },
        {
          name: "testName",
          label: "Test name",
          type: "text",
          value: test.testName || "",
          placeholder: "e.g. Full Mock 3",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Test name must be at least 2 characters.";
          }
        },
        {
          name: "date",
          label: "Test date",
          type: "date",
          value: test.date || utils.todayISO(),
          required: true,
          validate: function (value) {
            return utils.isValidDate(value) ? null : "Please choose a valid date.";
          }
        },
        {
          name: "totalQuestions",
          label: "Total questions",
          type: "number",
          value: test.totalQuestions || 100,
          min: 1,
          max: 1000,
          required: true,
          validate: function (value) {
            return value >= 1 && value <= 1000 ? null : "Total questions must be between 1 and 1000.";
          }
        },
        {
          name: "correct",
          label: "Correct answers",
          type: "number",
          value: test.correct === undefined ? "" : test.correct,
          min: 0,
          required: true,
          validate: function (value, values) {
            if (value < 0) return "Correct answers cannot be negative.";
            if (value > values.totalQuestions) return "Correct answers cannot exceed total questions.";
            return null;
          }
        },
        {
          name: "wrong",
          label: "Wrong answers",
          type: "number",
          value: test.wrong === undefined ? "" : test.wrong,
          min: 0,
          required: true,
          validate: function (value, values) {
            if (value < 0) return "Wrong answers cannot be negative.";
            if (value + Number(values.correct || 0) > values.totalQuestions) {
              return "Correct + wrong cannot exceed total questions.";
            }
            return null;
          }
        },
        {
          name: "unattempted",
          label: "Unattempted questions",
          type: "number",
          value: test.unattempted === undefined ? "" : test.unattempted,
          min: 0,
          required: true,
          validate: function (value, values) {
            var totalCounted = Number(values.correct || 0) + Number(values.wrong || 0) + Number(value || 0);
            if (value < 0) return "Unattempted questions cannot be negative.";
            if (totalCounted !== Number(values.totalQuestions)) {
              return "Correct + wrong + unattempted must equal total questions (currently " + totalCounted + ").";
            }
            return null;
          }
        },
        {
          name: "marksObtained",
          label: "Marks obtained",
          type: "number",
          value: test.marksObtained === undefined ? "" : test.marksObtained,
          step: "0.01",
          required: true,
          validate: function (value) {
            return isFinite(value) ? null : "Please enter a valid score.";
          }
        },
        {
          name: "timeTakenMin",
          label: "Time taken (minutes)",
          type: "number",
          value: test.timeTakenMin || 60,
          min: 1,
          max: 1440,
          required: true,
          validate: function (value) {
            return value >= 1 && value <= 1440 ? null : "Time taken must be between 1 and 1440 minutes.";
          }
        }
      ],
      onSubmit: function (values) {
        var record = {
          examName: values.examName,
          testName: values.testName.trim(),
          date: values.date,
          totalQuestions: values.totalQuestions,
          correct: values.correct,
          wrong: values.wrong,
          unattempted: values.unattempted,
          marksObtained: values.marksObtained,
          timeTakenMin: values.timeTakenMin,
          accuracy: accuracyOf(values)
        };
        if (existing) {
          Object.assign(existing, record);
        } else {
          record.id = utils.uid("mock");
          record.createdAt = new Date().toISOString();
          App.data.mocktests.push(record);
        }
        App.commit(existing ? "Mock test updated." : "Mock test result saved.");
      }
    });
  }

  function renderTrend(tests) {
    var recent = tests.slice(-8);
    if (!recent.length) {
      return '<div class="empty-state empty-state--compact">' + utils.icon("chart") +
        "<strong>No accuracy trend yet</strong><p>Record at least one mock test.</p></div>";
    }
    var max = Math.max.apply(null, recent.map(accuracyOf).concat([100]));
    return (
      '<div class="bar-chart">' +
      recent
        .map(function (test) {
          var accuracy = accuracyOf(test);
          return (
            '<div class="bar-column"><span class="bar-value">' + accuracy.toFixed(0) + "%</span>" +
              '<div class="bar-track"><div class="bar-fill bar-fill--green" style="height:' +
              ((accuracy / max) * 100).toFixed(1) + '%"></div></div>' +
              "<span>" + utils.escapeHtml(test.testName.length > 10 ? test.testName.slice(0, 10) + "…" : test.testName) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderImprovement(tests) {
    if (tests.length < 2) {
      return '<p class="muted">Add a second mock test to see your improvement.</p>';
    }
    var latest = tests[tests.length - 1];
    var previous = tests[tests.length - 2];
    var earlier = tests.slice(0, -1);
    var previousAverage = utils.sum(earlier, accuracyOf) / earlier.length;
    var deltaPrevious = accuracyOf(latest) - accuracyOf(previous);
    var deltaAverage = accuracyOf(latest) - previousAverage;

    return (
      '<div class="improvement-grid">' +
        '<div><span>Latest accuracy</span><strong>' + accuracyOf(latest).toFixed(1) + "%</strong></div>" +
        '<div><span>vs previous test</span><strong class="' + (deltaPrevious >= 0 ? "text-success" : "text-danger") + '">' +
          (deltaPrevious >= 0 ? "+" : "") + deltaPrevious.toFixed(1) + " pts</strong></div>" +
        '<div><span>vs earlier average</span><strong class="' + (deltaAverage >= 0 ? "text-success" : "text-danger") + '">' +
          (deltaAverage >= 0 ? "+" : "") + deltaAverage.toFixed(1) + " pts</strong></div>" +
      "</div>" +
      '<p class="muted small">Compared with "' + utils.escapeHtml(previous.testName) + '" on ' +
        utils.formatShortDate(previous.date) + ".</p>"
    );
  }

  function render(container) {
    var tests = sortedTests();
    var ascending = tests.slice();
    var average = tests.length ? utils.sum(tests, accuracyOf) / tests.length : 0;
    var best = tests.length ? Math.max.apply(null, tests.map(accuracyOf)) : 0;

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Measure, analyse, improve</p><h1>Mock Test Tracker</h1>' +
        '<p class="muted">Accuracy and improvement are calculated from your recorded attempts.</p></div>' +
        '<button class="btn btn-primary" type="button" data-action="add">' + utils.icon("plus") + " Record result</button>" +
      "</div>" +

      '<div class="stat-row">' +
        '<div class="card mini-stat"><span>Tests recorded</span><strong>' + tests.length + "</strong></div>" +
        '<div class="card mini-stat"><span>Average accuracy</span><strong>' + average.toFixed(1) + "%</strong></div>" +
        '<div class="card mini-stat"><span>Best accuracy</span><strong>' + best.toFixed(1) + "%</strong></div>" +
        '<div class="card mini-stat"><span>Average marks</span><strong>' +
          (tests.length ? (utils.sum(tests, function (test) { return test.marksObtained; }) / tests.length).toFixed(1) : "0") + "</strong></div>" +
      "</div>" +

      '<div class="analytics-grid">' +
        '<section class="card"><div class="card-heading"><div><h2>Accuracy trend</h2>' +
          '<p class="muted">Your last 8 recorded tests.</p></div></div>' + renderTrend(tests) + "</section>" +
        '<section class="card"><div class="card-heading"><div><h2>Improvement</h2>' +
          '<p class="muted">Latest result compared with earlier attempts.</p></div></div>' + renderImprovement(ascending) + "</section>" +
      "</div>" +

      '<section class="card table-card">' +
        '<div class="card-heading"><div><h2>Previous mock tests</h2><p class="muted">Newest first.</p></div></div>' +
        (tests.length
          ? '<div class="table-scroll"><table class="data-table"><thead><tr>' +
              "<th>Date</th><th>Test</th><th>Exam</th><th>Questions</th><th>Correct</th><th>Accuracy</th><th>Marks</th><th>Time</th><th></th>" +
            "</tr></thead><tbody>" +
            tests
              .slice()
              .reverse()
              .map(function (test) {
                return (
                  "<tr><td>" + utils.escapeHtml(utils.formatShortDate(test.date)) + "</td>" +
                  "<td><strong>" + utils.escapeHtml(test.testName) + "</strong></td>" +
                  "<td>" + utils.escapeHtml(test.examName) + "</td>" +
                  "<td>" + Number(test.totalQuestions) + "</td>" +
                  "<td>" + Number(test.correct) + "</td>" +
                  '<td><span class="pill pill--success">' + accuracyOf(test).toFixed(1) + "%</span></td>" +
                  "<td>" + Number(test.marksObtained) + "</td>" +
                  "<td>" + utils.formatMinutes(test.timeTakenMin) + "</td>" +
                  '<td><div class="row-actions">' +
                    '<button class="icon-button" type="button" data-action="edit" data-id="' + test.id + '" aria-label="Edit test">' + utils.icon("edit") + "</button>" +
                    '<button class="icon-button icon-button--danger" type="button" data-action="delete" data-id="' + test.id + '" aria-label="Delete test">' + utils.icon("trash") + "</button>" +
                  "</div></td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div>"
          : '<div class="empty-state">' + utils.icon("clip") +
            "<strong>No mock tests recorded</strong><p>Save your first result to unlock trends and improvement.</p>" +
            '<button class="btn btn-small btn-primary" data-action="add">Record a result</button></div>') +
      "</section>";

    $$("[data-action]", container).forEach(function (button) {
      button.addEventListener("click", function () {
        var action = button.getAttribute("data-action");
        if (action === "add") {
          openEditor(null);
          return;
        }
        var id = button.getAttribute("data-id");
        var test = App.data.mocktests.filter(function (item) {
          return item.id === id;
        })[0];
        if (!test) return;
        if (action === "edit") {
          openEditor(test);
        } else if (action === "delete") {
          if (!window.confirm("Delete this mock test result?")) return;
          App.data.mocktests = App.data.mocktests.filter(function (item) {
            return item.id !== id;
          });
          App.commit("Mock test result deleted.");
        }
      });
    });
  }

  App.registerModule("mocktests", {
    render: render
  });
})();
