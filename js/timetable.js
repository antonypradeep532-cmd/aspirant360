/*
 * Aspirant360 - timetable.js
 * --------------------------
 * A simple study planner. Each row stores a date, start time, subject, duration,
 * description and a completed flag.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;
  var viewDate = utils.todayISO();

  function isValidTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  }

  function openEditor(existing) {
    var item = existing || {};
    App.openModal({
      title: existing ? "Edit schedule block" : "Add schedule block",
      description: "Plan a focused block of study time.",
      fields: [
        {
          name: "date",
          label: "Date",
          type: "date",
          value: item.date || viewDate || utils.todayISO(),
          required: true,
          validate: function (value) {
            return utils.isValidDate(value) ? null : "Please choose a valid date.";
          }
        },
        {
          name: "time",
          label: "Start time",
          type: "time",
          value: item.time || "09:00",
          required: true,
          validate: function (value) {
            return isValidTime(value) ? null : "Please choose a valid time.";
          }
        },
        {
          name: "subject",
          label: "Subject",
          type: "text",
          value: item.subject || "",
          placeholder: "e.g. Quantitative Aptitude",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Subject must be at least 2 characters.";
          }
        },
        {
          name: "durationMin",
          label: "Duration (minutes)",
          type: "number",
          value: item.durationMin || 60,
          min: 5,
          max: 480,
          step: 5,
          required: true,
          validate: function (value) {
            return value >= 5 && value <= 480 ? null : "Duration must be between 5 and 480 minutes.";
          }
        },
        {
          name: "description",
          label: "Description (optional)",
          type: "textarea",
          value: item.description || "",
          placeholder: "What will you cover in this block?",
          rows: 3
        }
      ],
      onSubmit: function (values) {
        if (existing) {
          existing.date = values.date;
          existing.time = values.time;
          existing.subject = values.subject.trim();
          existing.durationMin = values.durationMin;
          existing.description = values.description.trim();
        } else {
          App.data.timetable.push({
            id: utils.uid("slot"),
            date: values.date,
            time: values.time,
            subject: values.subject.trim(),
            durationMin: values.durationMin,
            description: values.description.trim(),
            completed: false,
            createdAt: new Date().toISOString()
          });
          viewDate = values.date;
        }
        App.commit(existing ? "Schedule updated." : "Schedule block added.");
      }
    });
  }

  function renderList(container) {
    var items = App.data.timetable
      .filter(function (item) {
        return item.date === viewDate;
      })
      .sort(function (a, b) {
        return String(a.time).localeCompare(String(b.time));
      });

    if (!items.length) {
      return (
        '<div class="empty-state">' +
          utils.icon("calendar") +
          "<strong>Nothing planned for this date</strong>" +
          "<p>Add a study block or choose another date above.</p>" +
          '<button class="btn btn-small btn-primary" data-action="add">Add schedule block</button>' +
        "</div>"
      );
    }

    return (
      '<div class="list-stack schedule-list">' +
      items
        .map(function (item) {
          return (
            '<article class="list-row schedule-row' + (item.completed ? " is-complete" : "") + '">' +
              '<div class="schedule-time"><strong>' + utils.escapeHtml(item.time) + "</strong>" +
                "<span>" + utils.formatMinutes(item.durationMin) + "</span></div>" +
              '<div class="list-main">' +
                '<strong>' + utils.escapeHtml(item.subject) + "</strong>" +
                "<span>" + (item.description ? utils.escapeHtml(item.description) : "No description") + "</span>" +
              "</div>" +
              '<span class="pill ' + (item.completed ? "pill--success" : "pill--muted") + '">' +
                (item.completed ? "Completed" : "Planned") + "</span>" +
              '<div class="row-actions">' +
                '<button class="icon-button" type="button" data-action="toggle" data-id="' + item.id + '" title="' +
                  (item.completed ? "Mark as not done" : "Mark as completed") + '" aria-label="Toggle completion">' + utils.icon("check") + "</button>" +
                '<button class="icon-button" type="button" data-action="edit" data-id="' + item.id + '" title="Edit" aria-label="Edit">' + utils.icon("edit") + "</button>" +
                '<button class="icon-button icon-button--danger" type="button" data-action="delete" data-id="' + item.id + '" title="Delete" aria-label="Delete">' + utils.icon("trash") + "</button>" +
              "</div>" +
            "</article>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function render(container) {
    var dayItems = App.data.timetable.filter(function (item) {
      return item.date === viewDate;
    });
    var plannedMinutes = utils.sum(dayItems, function (item) {
      return item.durationMin;
    });
    var doneCount = dayItems.filter(function (item) {
      return !!item.completed;
    }).length;

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Plan your day</p><h1>My Timetable</h1>' +
        '<p class="muted">Schedule study blocks, mark them done and review any date.</p></div>' +
        '<button class="btn btn-primary" type="button" data-action="add">' + utils.icon("plus") + " Add schedule</button>" +
      "</div>" +

      '<section class="card filter-card">' +
        '<div class="filter-row">' +
          '<div class="form-field"><label class="field-label" for="viewDate">Showing schedule for</label>' +
            '<input class="field-control" type="date" id="viewDate" value="' + utils.escapeHtml(viewDate) + '"></div>' +
          '<button class="btn btn-secondary" type="button" data-action="today">Today</button>' +
          '<div class="filter-summary"><span>' + dayItems.length + " blocks</span><span>" + utils.formatMinutes(plannedMinutes) + " planned</span>" +
            "<span>" + doneCount + " completed</span></div>" +
        "</div>" +
      "</section>" +

      '<section class="card">' +
        '<div class="card-heading"><div><h2>' + utils.escapeHtml(utils.formatDate(viewDate, { weekday: "long", day: "numeric", month: "long" })) + "</h2>" +
          '<p class="muted">Blocks are sorted by start time.</p></div></div>' +
        renderList(container) +
      "</section>";

    $("#viewDate", container).addEventListener("change", function (event) {
      if (!utils.isValidDate(event.target.value)) {
        App.toast("Please choose a valid date.", "error");
        event.target.value = viewDate;
        return;
      }
      viewDate = event.target.value;
      App.renderActive();
    });

    $$("[data-action]", container).forEach(function (button) {
      button.addEventListener("click", function () {
        var action = button.getAttribute("data-action");
        if (action === "add") {
          openEditor(null);
          return;
        }
        if (action === "today") {
          viewDate = utils.todayISO();
          App.renderActive();
          return;
        }
        var id = button.getAttribute("data-id");
        var item = App.data.timetable.filter(function (entry) {
          return entry.id === id;
        })[0];
        if (!item) return;

        if (action === "toggle") {
          item.completed = !item.completed;
          App.commit(item.completed ? "Block marked complete." : "Block marked as planned.");
        } else if (action === "edit") {
          openEditor(item);
        } else if (action === "delete") {
          if (!window.confirm("Delete this schedule block?")) return;
          App.data.timetable = App.data.timetable.filter(function (entry) {
            return entry.id !== id;
          });
          App.commit("Schedule block deleted.");
        }
      });
    });
  }

  App.registerModule("timetable", {
    render: render
  });
})();
