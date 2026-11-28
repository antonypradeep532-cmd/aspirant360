/*
 * Aspirant360 - goals.js
 * ----------------------
 * Daily goals are small, measurable study targets such as
 * "Reasoning — 45 minutes". Completion is calculated from real saved goals.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;
  var viewDate = utils.todayISO();

  function openEditor(existing) {
    var goal = existing || {};
    App.openModal({
      title: existing ? "Edit daily goal" : "Add daily goal",
      description: "Set one clear target for a single day.",
      fields: [
        {
          name: "date",
          label: "Date",
          type: "date",
          value: goal.date || viewDate,
          required: true,
          validate: function (value) {
            return utils.isValidDate(value) ? null : "Please choose a valid date.";
          }
        },
        {
          name: "subject",
          label: "Subject",
          type: "text",
          value: goal.subject || "",
          placeholder: "e.g. Current Affairs",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Subject must be at least 2 characters.";
          }
        },
        {
          name: "targetMin",
          label: "Target duration (minutes)",
          type: "number",
          value: goal.targetMin || 45,
          min: 5,
          max: 600,
          step: 5,
          required: true,
          validate: function (value) {
            return value >= 5 && value <= 600 ? null : "Target must be between 5 and 600 minutes.";
          }
        }
      ],
      onSubmit: function (values) {
        if (existing) {
          existing.date = values.date;
          existing.subject = values.subject.trim();
          existing.targetMin = values.targetMin;
        } else {
          App.data.goals.push({
            id: utils.uid("goal"),
            date: values.date,
            subject: values.subject.trim(),
            targetMin: values.targetMin,
            completed: false,
            createdAt: new Date().toISOString()
          });
          viewDate = values.date;
        }
        App.commit(existing ? "Goal updated." : "Goal added.");
      }
    });
  }

  function goalRow(goal) {
    return (
      '<div class="list-row goal-row' + (goal.completed ? " is-complete" : "") + '">' +
        '<button class="check-button' + (goal.completed ? " is-checked" : "") + '" type="button" data-action="toggle" data-id="' + goal.id + '" aria-label="Toggle goal completion">' +
          (goal.completed ? utils.icon("check") : "") +
        "</button>" +
        '<div class="list-main"><strong>' + utils.escapeHtml(goal.subject) + "</strong>" +
          "<span>Target " + utils.formatMinutes(goal.targetMin) + "</span></div>" +
        '<div class="row-actions">' +
          '<button class="icon-button" type="button" data-action="edit" data-id="' + goal.id + '" aria-label="Edit goal">' + utils.icon("edit") + "</button>" +
          '<button class="icon-button icon-button--danger" type="button" data-action="delete" data-id="' + goal.id + '" aria-label="Delete goal">' + utils.icon("trash") + "</button>" +
        "</div>" +
      "</div>"
    );
  }

  function render(container) {
    var goals = App.data.goals.filter(function (goal) {
      return goal.date === viewDate;
    });
    var completed = goals.filter(function (goal) {
      return !!goal.completed;
    });
    var pending = goals.filter(function (goal) {
      return !goal.completed;
    });
    var percent = goals.length ? Math.round((completed.length / goals.length) * 100) : 0;
    var plannedMinutes = utils.sum(goals, function (goal) {
      return goal.targetMin;
    });
    var finishedMinutes = utils.sum(completed, function (goal) {
      return goal.targetMin;
    });

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Turn intention into action</p><h1>Daily Goals</h1>' +
        '<p class="muted">Create small targets and tick them off as you finish.</p></div>' +
        '<button class="btn btn-primary" type="button" data-action="add">' + utils.icon("plus") + " Add goal</button>" +
      "</div>" +

      '<section class="card filter-card">' +
        '<div class="filter-row">' +
          '<div class="form-field"><label class="field-label" for="goalDate">Goals for</label>' +
            '<input class="field-control" type="date" id="goalDate" value="' + utils.escapeHtml(viewDate) + '"></div>' +
          '<button class="btn btn-secondary" type="button" data-action="today">Today</button>' +
          '<div class="filter-summary"><span>' + goals.length + " goals</span><span>" + utils.formatMinutes(finishedMinutes) + " of " +
            utils.formatMinutes(plannedMinutes) + " targeted</span></div>" +
        "</div>" +
      "</section>" +

      '<div class="goals-layout">' +
        '<section class="card progress-card">' +
          '<div class="card-heading"><div><h2>Completion</h2><p class="muted">For ' + utils.escapeHtml(utils.formatDate(viewDate)) + "</p></div></div>" +
          '<div class="donut" style="--progress:' + percent + '%"><div class="donut-inner"><strong>' + percent + "%</strong><span>complete</span></div></div>" +
          '<div class="progress-stats"><span><strong>' + completed.length + "</strong> done</span><span><strong>" + pending.length + "</strong> pending</span></div>" +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Pending goals</h2><p class="muted">Still waiting for your focus.</p></div></div>' +
          (pending.length
            ? '<div class="list-stack">' + pending.map(goalRow).join("") + "</div>"
            : '<div class="empty-state empty-state--compact">' + utils.icon("target") +
              "<strong>All caught up</strong><p>No pending goals for this date.</p></div>") +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Completed goals</h2><p class="muted">Nice work — keep the momentum.</p></div></div>' +
          (completed.length
            ? '<div class="list-stack">' + completed.map(goalRow).join("") + "</div>"
            : '<div class="empty-state empty-state--compact">' + utils.icon("check") +
              "<strong>Nothing completed yet</strong><p>Tick a goal when you finish it.</p></div>") +
        "</section>" +
      "</div>";

    $("#goalDate", container).addEventListener("change", function (event) {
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
        var goal = App.data.goals.filter(function (item) {
          return item.id === id;
        })[0];
        if (!goal) return;

        if (action === "toggle") {
          goal.completed = !goal.completed;
          goal.completedAt = goal.completed ? new Date().toISOString() : null;
          App.commit(goal.completed ? "Goal completed. Well done!" : "Goal moved back to pending.");
        } else if (action === "edit") {
          openEditor(goal);
        } else if (action === "delete") {
          if (!window.confirm("Delete this goal?")) return;
          App.data.goals = App.data.goals.filter(function (item) {
            return item.id !== id;
          });
          App.commit("Goal deleted.");
        }
      });
    });
  }

  App.registerModule("goals", {
    render: render
  });
})();
