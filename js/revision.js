/*
 * Aspirant360 - revision.js
 * --------------------------
 * A lightweight spaced-revision system. After each completed revision, the
 * next date moves further away: 1, 3, 7, 14 then 30 days.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;

  var INTERVALS = [1, 3, 7, 14, 30];

  function nextInterval(count) {
    var safeCount = Math.max(0, Number(count) || 0);
    return INTERVALS[Math.min(safeCount, INTERVALS.length - 1)];
  }

  function openEditor(existing) {
    var item = existing || {};
    App.openModal({
      title: existing ? "Edit revision topic" : "Add revision topic",
      description: "Pick a first revision date. Later dates are scheduled automatically.",
      fields: [
        {
          name: "topic",
          label: "Topic",
          type: "text",
          value: item.topic || "",
          placeholder: "e.g. Fundamental Rights",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Topic must be at least 2 characters.";
          }
        },
        {
          name: "subject",
          label: "Subject",
          type: "text",
          value: item.subject || "General Studies",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Subject must be at least 2 characters.";
          }
        },
        {
          name: "nextDate",
          label: "Next revision date",
          type: "date",
          value: item.nextDate || utils.todayISO(),
          required: true,
          validate: function (value) {
            return utils.isValidDate(value) ? null : "Please choose a valid date.";
          }
        }
      ],
      onSubmit: function (values) {
        if (existing) {
          existing.topic = values.topic.trim();
          existing.subject = values.subject.trim();
          existing.nextDate = values.nextDate;
        } else {
          App.data.revision.push({
            id: utils.uid("rev"),
            topic: values.topic.trim(),
            subject: values.subject.trim(),
            nextDate: values.nextDate,
            count: 0,
            lastDoneDate: null,
            createdAt: new Date().toISOString()
          });
        }
        App.commit(existing ? "Revision updated." : "Revision added.");
      }
    });
  }

  function revisionRow(item, isDue) {
    var today = utils.todayISO();
    var overdue = item.nextDate < today;
    return (
      '<article class="list-row revision-row">' +
        '<span class="list-icon ' + (isDue ? "list-icon--orange" : "list-icon--indigo") + '">' + utils.icon("revision") + "</span>" +
        '<div class="list-main"><strong>' + utils.escapeHtml(item.topic) + "</strong>" +
          "<span>" + utils.escapeHtml(item.subject) + " · " + Number(item.count || 0) + " revision" + (Number(item.count) === 1 ? "" : "s") + " done</span></div>" +
        '<div class="revision-date"><span>Next</span><strong>' + utils.escapeHtml(utils.formatShortDate(item.nextDate)) + "</strong>" +
          (overdue ? '<small class="text-danger">Overdue</small>' : "") + "</div>" +
        '<div class="row-actions">' +
          '<button class="btn btn-small btn-primary" type="button" data-action="done" data-id="' + item.id + '">Done</button>' +
          '<button class="icon-button" type="button" data-action="edit" data-id="' + item.id + '" aria-label="Edit revision">' + utils.icon("edit") + "</button>" +
          '<button class="icon-button icon-button--danger" type="button" data-action="delete" data-id="' + item.id + '" aria-label="Delete revision">' + utils.icon("trash") + "</button>" +
        "</div>" +
      "</article>"
    );
  }

  function render(container) {
    var today = utils.todayISO();
    var items = App.data.revision.slice().sort(function (a, b) {
      return String(a.nextDate).localeCompare(String(b.nextDate));
    });
    var due = items.filter(function (item) {
      return item.nextDate <= today;
    });
    var doneToday = items.filter(function (item) {
      return item.lastDoneDate === today;
    });

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Remember more, study less</p><h1>Revision Manager</h1>' +
        '<p class="muted">Review topics just when you are about to forget them.</p></div>' +
        '<button class="btn btn-primary" type="button" data-action="add">' + utils.icon("plus") + " Add topic</button>" +
      "</div>" +

      '<div class="stat-row">' +
        '<div class="card mini-stat"><span>Due now</span><strong>' + due.length + "</strong></div>" +
        '<div class="card mini-stat"><span>Revised today</span><strong>' + doneToday.length + "</strong></div>" +
        '<div class="card mini-stat"><span>Total topics</span><strong>' + items.length + "</strong></div>" +
        '<div class="card mini-stat"><span>Spaced intervals</span><strong>1 · 3 · 7 · 14 · 30</strong></div>' +
      "</div>" +

      '<section class="card">' +
        '<div class="card-heading"><div><h2>Due for revision</h2><p class="muted">Topics with a next date on or before today.</p></div></div>' +
        (due.length
          ? '<div class="list-stack">' + due.map(function (item) {
              return revisionRow(item, true);
            }).join("") + "</div>"
          : '<div class="empty-state empty-state--compact">' + utils.icon("check") +
            "<strong>Everything is up to date</strong><p>No revisions are due today.</p></div>") +
      "</section>" +

      '<section class="card">' +
        '<div class="card-heading"><div><h2>All revision topics</h2><p class="muted">Mark a revision done to schedule the next one.</p></div></div>' +
        (items.length
          ? '<div class="list-stack">' + items.map(function (item) {
              return revisionRow(item, item.nextDate <= today);
            }).join("") + "</div>"
          : '<div class="empty-state">' + utils.icon("revision") +
            "<strong>No revision topics yet</strong><p>Add a topic to start a spaced-revision cycle.</p>" +
            '<button class="btn btn-small btn-primary" data-action="add">Add revision topic</button></div>') +
      "</section>";

    $$("[data-action]", container).forEach(function (button) {
      button.addEventListener("click", function () {
        var action = button.getAttribute("data-action");
        if (action === "add") {
          openEditor(null);
          return;
        }
        var id = button.getAttribute("data-id");
        var item = App.data.revision.filter(function (entry) {
          return entry.id === id;
        })[0];
        if (!item) return;

        if (action === "done") {
          item.count = Number(item.count || 0) + 1;
          item.lastDoneDate = today;
          item.nextDate = utils.addDaysISO(today, nextInterval(item.count));
          App.commit("Revision complete. Next one in " + nextInterval(item.count) + " days.");
        } else if (action === "edit") {
          openEditor(item);
        } else if (action === "delete") {
          if (!window.confirm("Delete this revision topic?")) return;
          App.data.revision = App.data.revision.filter(function (entry) {
            return entry.id !== id;
          });
          App.commit("Revision topic deleted.");
        }
      });
    });
  }

  App.registerModule("revision", {
    render: render
  });
})();
