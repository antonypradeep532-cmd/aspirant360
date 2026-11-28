/*
 * Aspirant360 - syllabus.js
 * --------------------------
 * Syllabus progress is stored separately for every target exam, so changing
 * your exam never mixes TNPSC topics with SSC or RRB topics.
 */

(function () {
  "use strict";

  var App = window.Aspirant360;
  var utils = App.utils;
  var $ = utils.$;
  var $$ = utils.$$;

  var STATUSES = [
    { id: "not-started", label: "Not Started", className: "status-none" },
    { id: "studying", label: "Studying", className: "status-studying" },
    { id: "completed", label: "Completed", className: "status-done" }
  ];

  // Editable starter topics. They are inserted only the first time an exam is opened.
  var SAMPLE_PATTERNS = {
    tnpsc: {
      Tamil: ["Grammar and Comprehension", "Tamil Literature", "Translation Skills"],
      English: ["Grammar", "Comprehension", "Vocabulary"],
      "General Studies": ["Indian Polity", "History", "Geography", "Economy"],
      Aptitude: ["Percentage", "Time and Work", "Reasoning"]
    },
    ssc: {
      "Quantitative Aptitude": ["Number System", "Algebra", "Geometry", "Data Interpretation"],
      Reasoning: ["Analogy", "Coding-Decoding", "Syllogism"],
      English: ["Reading Comprehension", "Grammar", "Vocabulary"],
      "General Awareness": ["Polity", "Science", "Current Affairs"]
    },
    rrb: {
      "General Awareness": ["Railway History", "Science", "Current Affairs"],
      Mathematics: ["Arithmetic", "Algebra", "Mensuration"],
      "Cognitive Ability": ["Series", "Puzzle", "Direction Sense"],
      English: ["Grammar", "Comprehension"]
    },
    tntet: {
      "Child Development": ["Growth and Development", "Learning Theories"],
      Pedagogy: ["Teaching Methods", "Classroom Management", "Assessment"],
      Mathematics: ["Number System", "Geometry", "Problem Solving"],
      Tamil: ["Language Skills", "Literature"]
    },
    ctet: {
      "Child Development": ["Developmental Stages", "Inclusive Education"],
      Pedagogy: ["Learning and Teaching", "Assessment", "ICT in Education"],
      Mathematics: ["Numbers", "Measurement", "Data Handling"],
      Language: ["Reading Comprehension", "Language Teaching"]
    },
    tnusrb: {
      "General Studies": ["Indian Polity", "History", "Geography"],
      Aptitude: ["Arithmetic", "Logical Reasoning"],
      English: ["Grammar", "Comprehension"],
      "Police Science": ["Law and Order", "Criminal Law Basics"]
    }
  };

  function patternFor(examId) {
    if (examId.indexOf("tnpsc") === 0) return SAMPLE_PATTERNS.tnpsc;
    if (examId.indexOf("ssc") === 0) return SAMPLE_PATTERNS.ssc;
    if (examId.indexOf("rrb") === 0) return SAMPLE_PATTERNS.rrb;
    if (examId.indexOf("tntet") === 0) return SAMPLE_PATTERNS.tntet;
    if (examId.indexOf("ctet") === 0) return SAMPLE_PATTERNS.ctet;
    if (examId.indexOf("tnusrb") === 0) return SAMPLE_PATTERNS.tnusrb;
    return SAMPLE_PATTERNS.tnpsc;
  }

  function sampleForExam(examId) {
    var pattern = patternFor(examId);
    var list = [];
    Object.keys(pattern).forEach(function (subject) {
      pattern[subject].forEach(function (topic) {
        list.push({
          id: utils.uid("topic"),
          subject: subject,
          topic: topic,
          status: "not-started",
          createdAt: new Date().toISOString()
        });
      });
    });
    return list;
  }

  /** Creates starter topics once per exam. Never overwrites existing progress. */
  function ensureSample() {
    var examId = App.data.settings.examId;
    if (!Array.isArray(App.data.syllabus[examId])) {
      App.data.syllabus[examId] = sampleForExam(examId);
      App.Storage.save(App.data);
    }
  }

  function statusLabel(id) {
    var found = STATUSES.filter(function (status) {
      return status.id === id;
    })[0];
    return found ? found.label : "Not Started";
  }

  function openEditor(existing) {
    var topic = existing || {};
    App.openModal({
      title: existing ? "Edit syllabus topic" : "Add syllabus topic",
      description: "Subjects are created automatically when you type a new subject name.",
      fields: [
        {
          name: "subject",
          label: "Subject",
          type: "text",
          value: topic.subject || "",
          placeholder: "e.g. Indian Polity",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Subject must be at least 2 characters.";
          }
        },
        {
          name: "topic",
          label: "Topic",
          type: "text",
          value: topic.topic || "",
          placeholder: "e.g. Fundamental Rights",
          required: true,
          validate: function (value) {
            return value.trim().length >= 2 ? null : "Topic must be at least 2 characters.";
          }
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          value: topic.status || "not-started",
          options: STATUSES.map(function (status) {
            return { value: status.id, label: status.label };
          })
        }
      ],
      onSubmit: function (values) {
        if (existing) {
          existing.subject = values.subject.trim();
          existing.topic = values.topic.trim();
          existing.status = values.status;
        } else {
          App.data.syllabus[App.data.settings.examId].push({
            id: utils.uid("topic"),
            subject: values.subject.trim(),
            topic: values.topic.trim(),
            status: values.status,
            createdAt: new Date().toISOString()
          });
        }
        App.commit(existing ? "Topic updated." : "Topic added.");
      }
    });
  }

  function render(container) {
    ensureSample();
    var examId = App.data.settings.examId;
    var topics = App.data.syllabus[examId];
    var subjects = [];
    topics.forEach(function (topic) {
      if (topic.subject && subjects.indexOf(topic.subject) === -1) subjects.push(topic.subject);
    });

    var filterSubject = container.dataset.subject || "all";
    var filterStatus = container.dataset.status || "all";
    if (filterSubject !== "all" && subjects.indexOf(filterSubject) === -1) filterSubject = "all";

    var visible = topics.filter(function (topic) {
      return (filterSubject === "all" || topic.subject === filterSubject) &&
        (filterStatus === "all" || topic.status === filterStatus);
    });

    var completedCount = topics.filter(function (topic) {
      return topic.status === "completed";
    }).length;
    var studyingCount = topics.filter(function (topic) {
      return topic.status === "studying";
    }).length;
    var percent = topics.length ? Math.round((completedCount / topics.length) * 100) : 0;

    // Group topics by subject for a tidy syllabus view.
    var grouped = {};
    visible.forEach(function (topic) {
      var key = topic.subject || "Other";
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(topic);
    });

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Exam-specific coverage</p><h1>Syllabus Tracker</h1>' +
        '<p class="muted">Tracking: <strong>' + utils.escapeHtml(utils.getExamLabel(examId)) + "</strong>. Your sample topics are fully editable.</p></div>" +
        '<button class="btn btn-primary" type="button" data-action="add">' + utils.icon("plus") + " Add topic</button>" +
      "</div>" +

      '<section class="card syllabus-stats">' +
        '<div><span>Total topics</span><strong>' + topics.length + "</strong></div>" +
        '<div><span>Completed</span><strong class="text-success">' + completedCount + "</strong></div>" +
        '<div><span>Studying</span><strong class="text-warning">' + studyingCount + "</strong></div>" +
        '<div><span>Not started</span><strong>' + (topics.length - completedCount - studyingCount) + "</strong></div>" +
        '<div class="syllabus-progress"><span>Overall coverage · ' + percent + "%</span>" +
          '<div class="progress"><div class="progress-fill" style="width:' + percent + '%"></div></div></div>' +
      "</section>" +

      '<section class="card filter-card">' +
        '<div class="filter-row">' +
          '<div class="form-field"><label class="field-label" for="subjectFilter">Subject</label>' +
            '<select class="field-control" id="subjectFilter"><option value="all">All subjects</option>' +
            subjects.map(function (subject) {
              return '<option value="' + utils.escapeHtml(subject) + '"' + (subject === filterSubject ? " selected" : "") + ">" +
                utils.escapeHtml(subject) + "</option>";
            }).join("") +
            "</select></div>" +
          '<div class="form-field"><label class="field-label" for="statusFilter">Status</label>' +
            '<select class="field-control" id="statusFilter"><option value="all">All statuses</option>' +
            STATUSES.map(function (status) {
              return '<option value="' + status.id + '"' + (status.id === filterStatus ? " selected" : "") + ">" +
                status.label + "</option>";
            }).join("") +
            "</select></div>" +
          '<div class="filter-summary"><span>Showing ' + visible.length + " of " + topics.length + " topics</span></div>" +
        "</div>" +
      "</section>" +

      (Object.keys(grouped).length
        ? Object.keys(grouped)
            .map(function (subject) {
              var subjectTopics = grouped[subject];
              var subjectDone = subjectTopics.filter(function (topic) {
                return topic.status === "completed";
              }).length;
              var subjectPercent = Math.round((subjectDone / subjectTopics.length) * 100);
              return (
                '<section class="card subject-card">' +
                  '<div class="card-heading"><div><h2>' + utils.escapeHtml(subject) + "</h2>" +
                    "<p class=\"muted\">" + subjectDone + " of " + subjectTopics.length + " topics completed</p></div>" +
                    '<span class="pill pill--soft">' + subjectPercent + "%</span></div>" +
                  '<div class="progress"><div class="progress-fill" style="width:' + subjectPercent + '%"></div></div>' +
                  '<div class="list-stack topic-list">' +
                  subjectTopics
                    .map(function (topic) {
                      return (
                        '<div class="list-row topic-row">' +
                          '<div class="list-main"><strong>' + utils.escapeHtml(topic.topic) + "</strong>" +
                            "<span>" + utils.escapeHtml(statusLabel(topic.status)) + "</span></div>" +
                          '<div class="status-switch">' +
                          STATUSES.map(function (status) {
                            return '<button type="button" class="status-chip ' + status.className +
                              (topic.status === status.id ? " is-active" : "") +
                              '" data-action="status" data-id="' + topic.id + '" data-status="' + status.id + '" title="' + status.label + '">' +
                              status.label + "</button>";
                          }).join("") +
                          "</div>" +
                          '<div class="row-actions">' +
                            '<button class="icon-button" type="button" data-action="edit" data-id="' + topic.id + '" aria-label="Edit topic">' + utils.icon("edit") + "</button>" +
                            '<button class="icon-button icon-button--danger" type="button" data-action="delete" data-id="' + topic.id + '" aria-label="Delete topic">' + utils.icon("trash") + "</button>" +
                          "</div>" +
                        "</div>"
                      );
                    })
                    .join("") +
                  "</div>" +
                "</section>"
              );
            })
            .join("")
        : '<section class="card empty-state">' + utils.icon("syllabus") +
          "<strong>No topics match these filters</strong><p>Change a filter or add a new topic.</p></section>"
      );

    $("#subjectFilter", container).addEventListener("change", function (event) {
      container.dataset.subject = event.target.value;
      App.renderActive();
    });
    $("#statusFilter", container).addEventListener("change", function (event) {
      container.dataset.status = event.target.value;
      App.renderActive();
    });

    $$("[data-action]", container).forEach(function (button) {
      button.addEventListener("click", function () {
        var action = button.getAttribute("data-action");
        if (action === "add") {
          openEditor(null);
          return;
        }
        var id = button.getAttribute("data-id");
        var topic = App.data.syllabus[examId].filter(function (item) {
          return item.id === id;
        })[0];
        if (!topic) return;

        if (action === "status") {
          topic.status = button.getAttribute("data-status");
          App.commit("Topic status updated.");
        } else if (action === "edit") {
          openEditor(topic);
        } else if (action === "delete") {
          if (!window.confirm("Delete this topic?")) return;
          App.data.syllabus[examId] = App.data.syllabus[examId].filter(function (item) {
            return item.id !== id;
          });
          App.commit("Topic deleted.");
        }
      });
    });
  }

  App.registerModule("syllabus", {
    render: render,
    onExamChange: ensureSample
  });
})();
