/*
 * Aspirant360 - notes.js
 * ----------------------
 * Two small tools in one screen: searchable notes and a quick task list.
 * The search text and task filter are kept in memory while this screen is open.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;

  var ui = { query: "", taskFilter: "all" };

  function openNoteEditor(existing) {
    var note = existing || {};
    App.openModal({
      title: existing ? "Edit note" : "New note",
      fields: [
        {
          name: "title",
          label: "Title",
          type: "text",
          value: note.title || "",
          placeholder: "e.g. Polity shortcut tricks",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Title must be at least 2 characters.";
          }
        },
        {
          name: "body",
          label: "Note",
          type: "textarea",
          value: note.body || "",
          placeholder: "Write your note here...",
          rows: 8,
          required: true,
          validate: function (value) {
            return value.trim().length >= 1 ? null : "Please write something in the note.";
          }
        }
      ],
      onSubmit: function (values) {
        if (existing) {
          existing.title = values.title.trim();
          existing.body = values.body.trim();
          existing.updatedAt = new Date().toISOString();
        } else {
          App.data.notes.unshift({
            id: utils.uid("note"),
            title: values.title.trim(),
            body: values.body.trim(),
            updatedAt: new Date().toISOString()
          });
        }
        App.commit(existing ? "Note updated." : "Note saved.");
      }
    });
  }

  function filteredNotes() {
    var query = ui.query.trim().toLowerCase();
    return App.data.notes
      .slice()
      .sort(function (a, b) {
        return String(b.updatedAt).localeCompare(String(a.updatedAt));
      })
      .filter(function (note) {
        if (!query) return true;
        return (
          String(note.title).toLowerCase().indexOf(query) !== -1 ||
          String(note.body).toLowerCase().indexOf(query) !== -1
        );
      });
  }

  function notesMarkup() {
    var notes = filteredNotes();
    if (!notes.length) {
      return (
        '<div class="empty-state empty-state--compact">' + utils.icon("note") +
        "<strong>" + (App.data.notes.length ? "No notes match your search" : "No notes yet") + "</strong>" +
        "<p>" + (App.data.notes.length ? "Try another keyword." : "Capture a formula, tip or revision point.") + "</p></div>"
      );
    }
    return (
      '<div class="note-grid">' +
      notes.map(function (note) {
        var preview = String(note.body).replace(/\s+/g, " ").slice(0, 130);
        return (
          '<article class="note-card">' +
            '<div class="note-card-top"><h3>' + utils.escapeHtml(note.title) + "</h3>" +
              '<div class="row-actions">' +
                '<button class="icon-button" type="button" data-note-action="edit" data-id="' + note.id + '" aria-label="Edit note">' + utils.icon("edit") + "</button>" +
                '<button class="icon-button icon-button--danger" type="button" data-note-action="delete" data-id="' + note.id + '" aria-label="Delete note">' + utils.icon("trash") + "</button>" +
              "</div></div>" +
            '<p>' + utils.escapeHtml(preview) + (String(note.body).length > 130 ? "…" : "") + "</p>" +
            '<small class="muted">Updated ' + utils.escapeHtml(utils.formatShortDate(utils.datePart(note.updatedAt))) + "</small>" +
          "</article>"
        );
      }).join("") +
      "</div>"
    );
  }

  function visibleTasks() {
    return App.data.tasks.filter(function (task) {
      if (ui.taskFilter === "active") return !task.completed;
      if (ui.taskFilter === "completed") return !!task.completed;
      return true;
    });
  }

  function tasksMarkup() {
    var tasks = visibleTasks();
    if (!tasks.length) {
      return '<div class="empty-state empty-state--compact">' + utils.icon("check") +
        "<strong>No tasks here</strong><p>Add a quick task to get started.</p></div>";
    }
    return (
      '<div class="list-stack">' +
      tasks.map(function (task) {
        return (
          '<div class="list-row task-row' + (task.completed ? " is-complete" : "") + '">' +
            '<button class="check-button' + (task.completed ? " is-checked" : "") + '" type="button" data-task-action="toggle" data-id="' + task.id + '" aria-label="Toggle task">' +
              (task.completed ? utils.icon("check") : "") +
            "</button>" +
            '<div class="list-main"><strong>' + utils.escapeHtml(task.title) + "</strong></div>" +
            '<button class="icon-button icon-button--danger" type="button" data-task-action="delete" data-id="' + task.id + '" aria-label="Delete task">' + utils.icon("trash") + "</button>" +
          "</div>"
        );
      }).join("") +
      "</div>"
    );
  }

  function render(container) {
    var activeCount = App.data.tasks.filter(function (task) {
      return !task.completed;
    }).length;

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Capture it now, use it later</p><h1>Notes &amp; Tasks</h1>' +
        '<p class="muted">Keep short notes and clear small next steps.</p></div>' +
        '<button class="btn btn-primary" type="button" data-note-action="new">' + utils.icon("plus") + " New note</button>" +
      "</div>" +

      '<div class="notes-layout">' +
        '<section class="card">' +
          '<div class="card-heading"><div><h2>My notes</h2><p class="muted">' + App.data.notes.length + " saved notes.</p></div></div>" +
          '<div class="search-field">' + utils.icon("search") +
            '<input type="search" id="noteSearch" placeholder="Search notes by title or text" value="' + utils.escapeHtml(ui.query) + '" aria-label="Search notes">' +
          "</div>" +
          '<div id="notesList">' + notesMarkup() + "</div>" +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Quick tasks</h2><p class="muted">' + activeCount + " active tasks.</p></div></div>" +
          '<form class="inline-form task-form" id="taskForm">' +
            '<input class="field-control" id="taskInput" type="text" maxlength="120" placeholder="e.g. Revise polity notes" aria-label="New task">' +
            '<button class="btn btn-primary" type="submit">' + utils.icon("plus") + " Add</button>" +
          "</form>" +
          '<div class="filter-chips">' +
            ["all", "active", "completed"].map(function (filter) {
              return '<button type="button" class="chip' + (ui.taskFilter === filter ? " is-active" : "") + '" data-task-filter="' + filter + '">' +
                filter.charAt(0).toUpperCase() + filter.slice(1) + "</button>";
            }).join("") +
          "</div>" +
          '<div id="tasksList">' + tasksMarkup() + "</div>" +
        "</section>" +
      "</div>";

    // Attach this delegated listener only ONCE per content area. The area is
    // reused on every navigation, so a plain addEventListener would pile up.
    if (!container.dataset.notesListenerAttached) {
      container.dataset.notesListenerAttached = "true";
      container.addEventListener("click", function (event) {
      var noteButton = event.target.closest ? event.target.closest("[data-note-action]") : null;
      if (noteButton) {
        var noteAction = noteButton.getAttribute("data-note-action");
        if (noteAction === "new") {
          openNoteEditor(null);
          return;
        }
        var noteId = noteButton.getAttribute("data-id");
        var note = App.data.notes.filter(function (item) { return item.id === noteId; })[0];
        if (!note) return;
        if (noteAction === "edit") {
          openNoteEditor(note);
        } else if (noteAction === "delete") {
          if (!window.confirm("Delete this note?")) return;
          App.data.notes = App.data.notes.filter(function (item) { return item.id !== noteId; });
          App.commit("Note deleted.");
        }
        return;
      }

      var taskButton = event.target.closest ? event.target.closest("[data-task-action]") : null;
      if (taskButton) {
        var taskId = taskButton.getAttribute("data-id");
        var task = App.data.tasks.filter(function (item) { return item.id === taskId; })[0];
        if (!task) return;
        var action = taskButton.getAttribute("data-task-action");
        if (action === "toggle") {
          task.completed = !task.completed;
          task.completedAt = task.completed ? new Date().toISOString() : null;
          App.commit(task.completed ? "Task completed." : "Task reopened.");
        } else if (action === "delete") {
          App.data.tasks = App.data.tasks.filter(function (item) { return item.id !== taskId; });
          App.commit("Task deleted.");
        }
        return;
      }

      var filterButton = event.target.closest ? event.target.closest("[data-task-filter]") : null;
      if (filterButton) {
        ui.taskFilter = filterButton.getAttribute("data-task-filter");
        $$("[data-task-filter]", container).forEach(function (chip) {
          chip.classList.toggle("is-active", chip === filterButton);
        });
        $("#tasksList", container).innerHTML = tasksMarkup();
      }
      });
    }

    $("#noteSearch", container).addEventListener("input", function (event) {
      ui.query = event.target.value;
      $("#notesList", container).innerHTML = notesMarkup();
    });

    $("#taskForm", container).addEventListener("submit", function (event) {
      event.preventDefault();
      var input = $("#taskInput", container);
      var title = input.value.trim();
      if (title.length < 2) {
        App.toast("Task must be at least 2 characters.", "error");
        input.focus();
        return;
      }
      App.data.tasks.unshift({
        id: utils.uid("task"),
        title: title,
        completed: false,
        createdAt: new Date().toISOString()
      });
      App.commit("Task added.");
    });
  }

  App.registerModule("notes", {
    render: render
  });
})();
