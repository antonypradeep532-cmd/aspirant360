/*
 * Aspirant360 - app.js
 * --------------------
 * This is the "control centre" of the SPA.
 * It creates shared helpers, handles navigation, themes, dialogs, toasts
 * and the Settings screen. Other files register themselves here.
 *
 * Beginner note:
 * We use normal <script> tags (not ES modules) so the app also works when you
 * double-click index.html. Every file adds its features to `window.Aspirant360`.
 */

(function () {
  "use strict";

  var App = (window.Aspirant360 = window.Aspirant360 || {});

  /* ------------------------------------------------------------------ *
   * 1. Fixed lists used across the app
   * ------------------------------------------------------------------ */

  var EXAM_GROUPS = [
    {
      name: "TNPSC",
      exams: [
        { id: "tnpsc-g1", label: "TNPSC Group 1" },
        { id: "tnpsc-g2", label: "TNPSC Group 2" },
        { id: "tnpsc-g2a", label: "TNPSC Group 2A" },
        { id: "tnpsc-g4", label: "TNPSC Group 4" }
      ]
    },
    {
      name: "SSC",
      exams: [
        { id: "ssc-cgl", label: "SSC CGL" },
        { id: "ssc-chsl", label: "SSC CHSL" },
        { id: "ssc-mts", label: "SSC MTS" },
        { id: "ssc-gd", label: "SSC GD" }
      ]
    },
    {
      name: "RRB",
      exams: [
        { id: "rrb-ntpc", label: "RRB NTPC" },
        { id: "rrb-group-d", label: "RRB Group D" },
        { id: "rrb-alp", label: "RRB ALP" },
        { id: "rrb-technician", label: "RRB Technician" }
      ]
    },
    {
      name: "TNTET",
      exams: [
        { id: "tntet-p1", label: "TNTET Paper 1" },
        { id: "tntet-p2", label: "TNTET Paper 2" }
      ]
    },
    {
      name: "CTET",
      exams: [
        { id: "ctet-p1", label: "CTET Paper 1" },
        { id: "ctet-p2", label: "CTET Paper 2" }
      ]
    },
    {
      name: "TNUSRB",
      exams: [
        { id: "tnusrb-si", label: "TNUSRB SI" },
        { id: "tnusrb-pc", label: "TNUSRB Police Constable" }
      ]
    }
  ];

  var EXAMS = EXAM_GROUPS.reduce(function (all, group) {
    return all.concat(group.exams);
  }, []);

  // Simple line icons. They are constants, so inserting them as HTML is safe.
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"></rect><rect x="14" y="3" width="7" height="7" rx="2"></rect><rect x="3" y="14" width="7" height="7" rx="2"></rect><rect x="14" y="14" width="7" height="7" rx="2"></rect>',
    timer: '<circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l3 2M9 2h6M12 2v2"></path>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4M16 3v4M3 10h18"></path>',
    target: '<circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="5"></circle><circle cx="12" cy="12" r="1.5"></circle>',
    syllabus: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"></path><path d="M8 7h8M8 11h6"></path>',
    revision: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>',
    clip: '<path d="M9 4h6a3 3 0 0 1 3 3v13H6V7a3 3 0 0 1 3-3z"></path><path d="M9 4V3h6v1M9 11h6M9 15h4"></path>',
    note: '<path d="M5 3h14v18H5z"></path><path d="M9 8h6M9 12h6M9 16h3"></path>',
    settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.56V21h-4v-.04A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.33l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1H3v-4h.04A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.33-1.87l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.56V3h4v.04A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.33l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.6.68 1 1.3 1H21v4h-.04c-.62 0-1.16.4-1.3 1z"></path>',
    sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"></path>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"></path>',
    plus: '<path d="M12 5v14M5 12h14"></path>',
    edit: '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"></path>',
    trash: '<path d="M4 7h16M10 3h4M6 7l1 14h10l1-14M10 11v6M14 11v6"></path>',
    check: '<path d="M5 13l4 4L19 7"></path>',
    play: '<path d="M8 5l11 7-11 7z"></path>',
    pause: '<path d="M8 5v14M16 5v14"></path>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"></path><path d="M4 4v5h5"></path>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"></path>',
    upload: '<path d="M12 17V5M7 9l5-5 5 5M4 21h16"></path>',
    search: '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"></path>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path><path d="M19 17l.7 1.8L21.5 19l-1.8.7L19 21.5l-.7-1.8L16.5 19l1.8-.2z"></path>'
  };

  var NAV_ITEMS = [
    { id: "dashboard", label: "Dashboard", icon: "grid" },
    { id: "timer", label: "Study Timer", icon: "timer" },
    { id: "timetable", label: "My Timetable", icon: "calendar" },
    { id: "goals", label: "Daily Goals", icon: "target" },
    { id: "syllabus", label: "Syllabus Tracker", icon: "syllabus" },
    { id: "revision", label: "Revision Manager", icon: "revision" },
    { id: "mocktests", label: "Mock Test Tracker", icon: "clip" },
    { id: "analytics", label: "Study Analytics", icon: "chart" },
    { id: "notes", label: "Notes & Tasks", icon: "note" },
    { id: "settings", label: "Settings", icon: "settings" }
  ];

  /* ------------------------------------------------------------------ *
   * 2. Small reusable helpers
   * ------------------------------------------------------------------ */

  function icon(name) {
    return (
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      (ICONS[name] || ICONS.note) +
      "</svg>"
    );
  }

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /** Escape text before putting it inside an HTML template string. */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /** Create a unique id like "goal_lx9f2k_1a3". */
  function uid(prefix) {
    return (
      (prefix || "id") +
      "_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 7)
    );
  }

  /** Local date (YYYY-MM-DD), not UTC, so India/users never see an off-by-one day. */
  function dateISO(date) {
    var d = date || new Date();
    var month = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + month + "-" + day;
  }

  function todayISO() {
    return dateISO(new Date());
  }

  function parseISODate(value) {
    if (!value || typeof value !== "string") return null;
    var parts = value.slice(0, 10).split("-");
    if (parts.length !== 3) return null;
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  function isValidDate(value) {
    return !!parseISODate(value);
  }

  function addDaysISO(value, days) {
    var date = parseISODate(value) || new Date();
    date.setDate(date.getDate() + days);
    return dateISO(date);
  }

  /** Get YYYY-MM-DD from an ISO timestamp such as "2026-11-28T18:30:00.000Z". */
  function datePart(value) {
    if (!value) return "";
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value).slice(0, 10);
    return dateISO(date);
  }

  function daysBetween(fromISO, toISO) {
    var from = parseISODate(fromISO);
    var to = parseISODate(toISO);
    if (!from || !to) return 0;
    return Math.round((to.getTime() - from.getTime()) / 86400000);
  }

  function formatDate(value, options) {
    var date = parseISODate(value);
    if (!date) return "—";
    return date.toLocaleDateString(undefined, options || { day: "numeric", month: "short", year: "numeric" });
  }

  function formatShortDate(value) {
    return formatDate(value, { day: "numeric", month: "short" });
  }

  function formatMinutes(minutes) {
    var total = Math.max(0, Math.round(Number(minutes) || 0));
    var hours = Math.floor(total / 60);
    var mins = total % 60;
    if (!hours) return mins + "m";
    if (!mins) return hours + "h";
    return hours + "h " + mins + "m";
  }

  function formatSeconds(totalSeconds) {
    var total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Number(value) || 0));
  }

  function toNumber(value, fallback) {
    var number = Number(value);
    return isFinite(number) ? number : fallback === undefined ? 0 : fallback;
  }

  function sum(list, getter) {
    return (list || []).reduce(function (total, item) {
      return total + (Number(getter(item)) || 0);
    }, 0);
  }

  function getExam(id) {
    for (var i = 0; i < EXAMS.length; i += 1) {
      if (EXAMS[i].id === id) return EXAMS[i];
    }
    return EXAMS[0];
  }

  function getExamLabel(id) {
    return getExam(id).label;
  }

  function greeting() {
    var hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    if (hour < 21) return "Good evening";
    return "Good night";
  }

  App.constants = {
    EXAMS: EXAMS,
    EXAM_GROUPS: EXAM_GROUPS,
    NAV_ITEMS: NAV_ITEMS,
    ICONS: ICONS
  };
  App.utils = {
    $: $,
    $$: $$,
    icon: icon,
    escapeHtml: escapeHtml,
    uid: uid,
    dateISO: dateISO,
    todayISO: todayISO,
    parseISODate: parseISODate,
    isValidDate: isValidDate,
    addDaysISO: addDaysISO,
    datePart: datePart,
    daysBetween: daysBetween,
    formatDate: formatDate,
    formatShortDate: formatShortDate,
    formatMinutes: formatMinutes,
    formatSeconds: formatSeconds,
    clamp: clamp,
    toNumber: toNumber,
    sum: sum,
    getExam: getExam,
    getExamLabel: getExamLabel,
    greeting: greeting
  };

  /* ------------------------------------------------------------------ *
   * 3. App state and module system
   * ------------------------------------------------------------------ */

  App.data = App.Storage.load();
  App.modules = {};
  App.state = {
    activeSection: "dashboard",
    sidebarOpen: false,
    resolvedTheme: "light"
  };

  /** Each feature file calls this to add its screen to the SPA. */
  App.registerModule = function (name, module) {
    App.modules[name] = module;
  };

  /** Call all modules that want to know when the target exam changed. */
  App.notifyExamChange = function (oldId, newId) {
    if (oldId === newId) return;
    Object.keys(App.modules).forEach(function (key) {
      var module = App.modules[key];
      if (typeof module.onExamChange === "function") {
        module.onExamChange(oldId, newId);
      }
    });
  };

  /** Save the current data and repaint only the section the user is viewing. */
  App.commit = function (message) {
    var ok = App.Storage.save(App.data);
    updateSidebarExam();
    App.renderActive();
    App.updateMiniTimer();
    if (!ok) {
      App.toast("Browser storage is unavailable or full. Changes may not persist.", "error");
    } else if (message) {
      App.toast(message, "success");
    }
    return ok;
  };

  /** Replace all in-memory data (used by Import and Clear data). */
  App.reloadData = function (data, message) {
    App.data = App.Storage.normalizeData(data);
    App.Storage.save(App.data);
    applyTheme();
    updateSidebarExam();
    Object.keys(App.modules).forEach(function (key) {
      var module = App.modules[key];
      if (typeof module.onDataReset === "function") module.onDataReset();
    });
    App.renderActive();
    App.updateMiniTimer();
    if (message) App.toast(message, "success");
  };

  App.renderActive = function () {
    var content = $("#content");
    if (!content) return;
    var module = App.modules[App.state.activeSection];
    content.innerHTML = "";
    if (!module || typeof module.render !== "function") {
      content.innerHTML =
        '<section class="card empty-state"><h2>Section unavailable</h2><p>This section could not be loaded.</p></section>';
      return;
    }
    module.render(content);
  };

  App.navigate = function (sectionId) {
    if (!App.modules[sectionId] && sectionId !== "settings") return;
    App.state.activeSection = sectionId;
    App.renderActive();
    $$("[data-nav]").forEach(function (button) {
      var active = button.getAttribute("data-nav") === sectionId;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    var title = $("#pageTitle");
    if (title) {
      var item = NAV_ITEMS.filter(function (nav) {
        return nav.id === sectionId;
      })[0];
      title.textContent = item ? item.label : "Dashboard";
    }
    App.closeSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ------------------------------------------------------------------ *
   * 4. Toast messages and notifications
   * ------------------------------------------------------------------ */

  App.toast = function (message, type) {
    var region = $("#toastRegion");
    if (!region) return;
    var toast = document.createElement("div");
    toast.className = "toast toast--" + (type || "success");
    toast.setAttribute("role", "status");
    toast.innerHTML = icon(type === "error" ? "bell" : "check") + "<span>" + escapeHtml(message) + "</span>";
    region.appendChild(toast);
    window.setTimeout(function () {
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        toast.remove();
      }, 250);
    }, 4200);
  };

  App.notify = function (title, body) {
    if (!App.data.settings.notificationsEnabled) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      new Notification(title, { body: body });
    } catch (error) {
      console.warn("Desktop notification skipped:", error);
    }
  };

  App.requestNotifications = function () {
    if (!("Notification" in window)) {
      App.toast("This browser does not support desktop notifications.", "error");
      return Promise.resolve(false);
    }
    return Notification.requestPermission().then(function (permission) {
      var granted = permission === "granted";
      App.data.settings.notificationsEnabled = granted;
      App.commit(granted ? "Desktop notifications enabled." : "Notifications were not enabled.");
      return granted;
    });
  };

  /* ------------------------------------------------------------------ *
   * 5. Reusable modal form
   * ------------------------------------------------------------------ */

  App.openModal = function (config) {
    var dialog = $("#appModal");
    var form = $("#modalForm");
    var body = $("#modalBody");
    if (!dialog || !form || !body) return;

    var fields = config.fields || [];
    // Only the field area is replaced. The header and footer stay in place.
    body.innerHTML = "";

    var heading = $("#modalTitle");
    var description = $("#modalDescription");
    var submitButton = $("#modalSubmit");
    if (heading) heading.textContent = config.title || "Add details";
    if (description) {
      description.textContent = config.description || "";
      description.hidden = !config.description;
    }
    if (submitButton) submitButton.textContent = config.submitLabel || "Save";

    fields.forEach(function (field) {
      var wrapper = document.createElement("div");
      wrapper.className = "form-field";

      var label = document.createElement("label");
      label.className = "field-label";
      label.setAttribute("for", "modal_" + field.name);
      label.textContent = field.label + (field.required ? " *" : "");
      wrapper.appendChild(label);

      var input;
      if (field.type === "select") {
        input = document.createElement("select");
        (field.options || []).forEach(function (option) {
          var item = typeof option === "string" ? { value: option, label: option } : option;
          var optionEl = document.createElement("option");
          optionEl.value = item.value;
          optionEl.textContent = item.label;
          input.appendChild(optionEl);
        });
      } else if (field.type === "textarea") {
        input = document.createElement("textarea");
        input.rows = field.rows || 4;
      } else {
        input = document.createElement("input");
        input.type = field.type || "text";
      }

      input.id = "modal_" + field.name;
      input.name = field.name;
      input.className = "field-control";
      if (field.value !== undefined && field.value !== null) input.value = field.value;
      if (field.placeholder) input.placeholder = field.placeholder;
      if (field.required) input.required = true;
      if (field.min !== undefined) input.min = field.min;
      if (field.max !== undefined) input.max = field.max;
      if (field.step !== undefined) input.step = field.step;

      wrapper.appendChild(input);
      if (field.hint) {
        var hint = document.createElement("small");
        hint.className = "field-hint";
        hint.textContent = field.hint;
        wrapper.appendChild(hint);
      }
      body.appendChild(wrapper);
    });

    var errorBox = document.createElement("p");
    errorBox.className = "form-error";
    errorBox.hidden = true;
    errorBox.setAttribute("role", "alert");
    body.appendChild(errorBox);

    // Replacing the form content means old submit listeners are gone with it.
    form.onsubmit = function (event) {
      event.preventDefault();
      errorBox.hidden = true;

      if (!form.reportValidity()) return;

      var values = {};
      var problems = [];
      fields.forEach(function (field) {
        var input = form.elements[field.name];
        var value = input.value.trim ? input.value.trim() : input.value;
        if (field.type === "number") value = value === "" ? "" : Number(value);
        values[field.name] = value;
        if (typeof field.validate === "function") {
          var problem = field.validate(value, values);
          if (problem) problems.push({ field: field.name, message: problem });
        }
      });

      if (problems.length) {
        errorBox.textContent = problems[0].message;
        errorBox.hidden = false;
        var invalid = form.elements[problems[0].field];
        if (invalid && invalid.focus) invalid.focus();
        return;
      }

      var api = {
        close: function () {
          if (dialog.open) dialog.close();
        },
        showError: function (message) {
          errorBox.textContent = message;
          errorBox.hidden = false;
        },
        field: function (name) {
          return form.elements[name];
        }
      };

      try {
        var result = config.onSubmit(values, api);
        if (result !== false) api.close();
      } catch (error) {
        console.error("Modal submit failed:", error);
        api.showError("Something went wrong. Please try again.");
      }
    };

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");

    window.setTimeout(function () {
      var first = form.querySelector("input, select, textarea");
      if (first) first.focus();
    }, 30);
  };

  /* ------------------------------------------------------------------ *
   * 6. Theme handling
   * ------------------------------------------------------------------ */

  var darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function resolveTheme(mode) {
    if (mode === "light" || mode === "dark") return mode;
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }

  function applyTheme() {
    var resolved = resolveTheme(App.data.settings.themeMode);
    App.state.resolvedTheme = resolved;
    document.documentElement.setAttribute("data-theme", resolved);

    var button = $("#themeToggle");
    if (button) {
      var isDark = resolved === "dark";
      button.innerHTML = icon(isDark ? "sun" : "moon");
      button.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
      button.title = isDark ? "Switch to light theme" : "Switch to dark theme";
    }
  }

  if (darkQuery) {
    if (typeof darkQuery.addEventListener === "function") {
      darkQuery.addEventListener("change", function () {
        if (App.data.settings.themeMode === "auto") applyTheme();
      });
    } else if (typeof darkQuery.addListener === "function") {
      darkQuery.addListener(function () {
        if (App.data.settings.themeMode === "auto") applyTheme();
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 7. Shell events (sidebar, theme button, modal backdrop)
   * ------------------------------------------------------------------ */

  function updateSidebarExam() {
    var label = $("#sidebarExam");
    if (label) label.textContent = getExamLabel(App.data.settings.examId);
    var mini = $("#miniExam");
    if (mini) mini.textContent = getExamLabel(App.data.settings.examId);
  }

  App.openSidebar = function () {
    var sidebar = $("#sidebar");
    var overlay = $("#sidebarOverlay");
    if (!sidebar || !overlay) return;
    sidebar.classList.add("is-open");
    overlay.classList.add("is-visible");
    App.state.sidebarOpen = true;
  };

  App.closeSidebar = function () {
    var sidebar = $("#sidebar");
    var overlay = $("#sidebarOverlay");
    if (!sidebar || !overlay) return;
    sidebar.classList.remove("is-open");
    overlay.classList.remove("is-visible");
    App.state.sidebarOpen = false;
  };

  function bindShell() {
    // Event delegation: one listener handles sidebar buttons AND buttons that
    // appear later inside rendered sections. No listeners pile up on navigation.
    document.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest("[data-nav]") : null;
      if (button) App.navigate(button.getAttribute("data-nav"));
    });

    var menuButton = $("#menuToggle");
    if (menuButton) menuButton.addEventListener("click", App.openSidebar);

    var overlay = $("#sidebarOverlay");
    if (overlay) overlay.addEventListener("click", App.closeSidebar);

    var themeButton = $("#themeToggle");
    if (themeButton) {
      themeButton.addEventListener("click", function () {
        App.data.settings.themeMode = App.state.resolvedTheme === "dark" ? "light" : "dark";
        App.Storage.save(App.data);
        applyTheme();
        if (App.state.activeSection === "settings") App.renderActive();
        App.toast("Theme set to " + App.data.settings.themeMode + " mode.");
      });
    }

    var dialog = $("#appModal");
    if (dialog) {
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) dialog.close();
      });
      $$("[data-modal-close]", dialog).forEach(function (button) {
        button.addEventListener("click", function () {
          dialog.close();
        });
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 8. Mini timer shown in the top bar (updated by timer.js every tick)
   * ------------------------------------------------------------------ */

  App.updateMiniTimer = function () {
    var chip = $("#miniTimer");
    if (!chip) return;
    var timer = App.data.timer;
    var remaining = timer.isRunning && timer.endAt
      ? Math.max(0, Math.ceil((Number(timer.endAt) - Date.now()) / 1000))
      : Number(timer.remainingSec) || 0;
    chip.textContent = timer.isRunning
      ? "Focus " + App.utils.formatSeconds(remaining)
      : remaining > 0 && remaining < timer.durationSec
        ? "Paused " + App.utils.formatSeconds(remaining)
        : "Timer ready";
    chip.classList.toggle("is-live", !!timer.isRunning);
  };

  /* ------------------------------------------------------------------ *
   * 9. Settings screen (kept here because it configures the whole app)
   * ------------------------------------------------------------------ */

  function examOptions(selectedId) {
    return App.constants.EXAM_GROUPS.map(function (group) {
      return (
        '<optgroup label="' + escapeHtml(group.name) + '">' +
        group.exams
          .map(function (exam) {
            return (
              '<option value="' + exam.id + '"' +
              (exam.id === selectedId ? " selected" : "") +
              ">" +
              escapeHtml(exam.label) +
              "</option>"
            );
          })
          .join("") +
        "</optgroup>"
      );
    }).join("");
  }

  function renderSettings(container) {
    var settings = App.data.settings;
    var counts = {
      sessions: App.data.sessions.length,
      goals: App.data.goals.length,
      tests: App.data.mocktests.length,
      notes: App.data.notes.length
    };

    container.innerHTML =
      '<div class="page-heading">' +
        '<div><p class="eyebrow">Personalise your workspace</p><h1>Settings</h1>' +
        '<p class="muted">Set your target, control the theme and manage your saved data.</p></div>' +
      "</div>" +

      '<form class="card settings-card" id="settingsForm">' +
        '<div class="card-heading"><div><h2>Study preferences</h2><p class="muted">These values power your dashboard, countdown and daily target.</p></div></div>' +
        '<div class="form-grid">' +
          '<div class="form-field"><label class="field-label" for="displayName">Your name</label>' +
            '<input class="field-control" id="displayName" name="displayName" required maxlength="40" value="' + escapeHtml(settings.displayName) + '" placeholder="e.g. Ananya"></div>' +
          '<div class="form-field"><label class="field-label" for="examId">Target examination *</label>' +
            '<select class="field-control" id="examId" name="examId">' + examOptions(settings.examId) + "</select></div>" +
          '<div class="form-field"><label class="field-label" for="examDate">Exam date</label>' +
            '<input class="field-control" type="date" id="examDate" name="examDate" value="' + escapeHtml(settings.examDate) + '">' +
            '<small class="field-hint">Used only for the countdown on your dashboard.</small></div>' +
          '<div class="form-field"><label class="field-label" for="dailyTargetMinutes">Daily study target (minutes) *</label>' +
            '<input class="field-control" type="number" id="dailyTargetMinutes" name="dailyTargetMinutes" min="5" max="1440" step="5" required value="' + escapeHtml(settings.dailyTargetMinutes) + '"></div>' +
          '<div class="form-field"><label class="field-label" for="themeMode">Appearance</label>' +
            '<select class="field-control" id="themeMode" name="themeMode">' +
              '<option value="auto"' + (settings.themeMode === "auto" ? " selected" : "") + '>Automatic (follow system)</option>' +
              '<option value="light"' + (settings.themeMode === "light" ? " selected" : "") + '>Light</option>' +
              '<option value="dark"' + (settings.themeMode === "dark" ? " selected" : "") + '>Dark</option>' +
            "</select></div>" +
        "</div>" +
        '<div class="card-actions"><button class="btn btn-primary" type="submit">' + icon("check") + " Save preferences</button></div>" +
      "</form>" +

      '<div class="settings-grid">' +
        '<section class="card">' +
          '<div class="card-heading"><div><h2>Notifications</h2><p class="muted">Get a desktop message when a focus session finishes.</p></div></div>' +
          '<div class="setting-row"><div><strong>' + (settings.notificationsEnabled ? "Enabled" : "Not enabled") + "</strong>" +
            '<p class="muted small">An in-app toast is always shown; this adds an operating-system notification.</p></div>' +
            '<button class="btn btn-secondary" id="enableNotifications" type="button">' + icon("bell") + " Enable desktop alerts</button></div>" +
        "</section>" +

        '<section class="card">' +
          '<div class="card-heading"><div><h2>Your data</h2><p class="muted">Everything is stored in this browser only.</p></div></div>' +
          '<div class="data-stats">' +
            '<span><strong>' + counts.sessions + "</strong> sessions</span>" +
            '<span><strong>' + counts.goals + "</strong> goals</span>" +
            '<span><strong>' + counts.tests + "</strong> mock tests</span>" +
            '<span><strong>' + counts.notes + "</strong> notes</span>" +
          "</div>" +
          '<div class="button-row">' +
            '<button class="btn btn-secondary" id="exportData" type="button">' + icon("download") + " Export JSON</button>" +
            '<label class="btn btn-secondary file-button">' + icon("upload") + " Import JSON" +
              '<input type="file" id="importData" accept="application/json,.json" hidden></label>' +
            '<button class="btn btn-danger" id="clearData" type="button">' + icon("trash") + " Clear data</button>" +
          "</div>" +
          '<p class="muted small">Tip: export a backup before clearing data or switching browsers.</p>' +
        "</section>" +
      "</div>";

    var form = $("#settingsForm", container);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var displayName = $("#displayName", form).value.trim();
      var examId = $("#examId", form).value;
      var examDate = $("#examDate", form).value;
      var target = Number($("#dailyTargetMinutes", form).value);
      var oldExam = App.data.settings.examId;

      if (!displayName) {
        App.toast("Please enter your name.", "error");
        return;
      }
      var examExists = App.constants.EXAMS.some(function (exam) {
        return exam.id === examId;
      });
      if (!examExists) {
        App.toast("Please choose a valid examination.", "error");
        return;
      }
      if (examDate && !App.utils.isValidDate(examDate)) {
        App.toast("Please enter a valid exam date.", "error");
        return;
      }
      if (!isFinite(target) || target < 5 || target > 1440) {
        App.toast("Daily target must be between 5 and 1440 minutes.", "error");
        return;
      }

      App.data.settings.displayName = displayName;
      App.data.settings.examId = examId;
      App.data.settings.examDate = examDate;
      App.data.settings.dailyTargetMinutes = target;
      App.data.settings.themeMode = $("#themeMode", form).value;

      applyTheme();
      App.Storage.save(App.data);
      App.notifyExamChange(oldExam, examId);
      App.commit("Settings saved.");
    });

    $("#enableNotifications", container).addEventListener("click", function () {
      App.requestNotifications();
    });

    $("#exportData", container).addEventListener("click", function () {
      App.Storage.exportToFile(App.data);
      App.toast("Backup downloaded.");
    });

    $("#importData", container).addEventListener("change", function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!window.confirm("Importing will replace all current data. Continue?")) {
        event.target.value = "";
        return;
      }
      App.Storage.importFromFile(file)
        .then(function (data) {
          App.reloadData(data, "Backup imported successfully.");
        })
        .catch(function (error) {
          App.toast(error.message || "Import failed.", "error");
        })
        .finally(function () {
          event.target.value = "";
        });
    });

    $("#clearData", container).addEventListener("click", function () {
      var confirmed = window.confirm(
        "Clear ALL Aspirant360 data? This cannot be undone. Export a backup first if you are unsure."
      );
      if (!confirmed) return;
      App.Storage.clear();
      App.reloadData(App.Storage.createDefaultData(), "All data cleared. A fresh workspace is ready.");
    });
  }

  App.registerModule("settings", {
    render: renderSettings
  });

  /* ------------------------------------------------------------------ *
   * 10. Start the application after the HTML and all scripts are ready
   * ------------------------------------------------------------------ */

  function init() {
    // Modules are registered by their own scripts before DOMContentLoaded fires.
    App.data = App.Storage.load();
    bindShell();
    applyTheme();
    updateSidebarExam();

    Object.keys(App.modules).forEach(function (key) {
      var module = App.modules[key];
      if (typeof module.init === "function") module.init();
    });

    App.navigate("dashboard");
    App.updateMiniTimer();

    if (App.storageWarning) {
      App.toast(App.storageWarning, "error");
      App.storageWarning = null;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
