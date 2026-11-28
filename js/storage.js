/*
 * Aspirant360 - storage.js
 * ------------------------
 * This file is the ONLY place that talks to localStorage for the main app data.
 * Keeping storage in one file makes the rest of the app easier to understand.
 *
 * Beginner note:
 * localStorage stores strings. So we convert our JavaScript object into a
 * JSON string when saving, and convert the string back into an object when loading.
 */

(function () {
  "use strict";

  // The global object shared by all our JavaScript files.
  var App = (window.Aspirant360 = window.Aspirant360 || {});

  // Change this key if you ever want to start with a completely fresh store.
  var STORAGE_KEY = "aspirant360.data.v1";

  /**
   * Returns a brand new default data object.
   * Every array starts empty; the syllabus module adds sample topics later.
   */
  function createDefaultData() {
    return {
      version: 1,
      settings: {
        displayName: "Aspirant",
        examId: "tnpsc-g2",
        examDate: "",
        dailyTargetMinutes: 120,
        themeMode: "auto", // "auto", "light" or "dark"
        notificationsEnabled: false
      },
      // A running timer is saved too, so a refresh does not lose your session.
      timer: {
        mode: "pomodoro",
        durationSec: 25 * 60,
        remainingSec: 25 * 60,
        endAt: null,
        isRunning: false,
        subject: "General Studies",
        startedAt: null
      },
      sessions: [],   // completed focus sessions only
      timetable: [],
      goals: [],
      syllabus: {},   // shape: { "tnpsc-g2": [ { id, subject, topic, status } ] }
      revision: [],
      mocktests: [],
      notes: [],
      tasks: []
    };
  }

  /**
   * Makes sure loaded/imported data always has the fields our app expects.
   * This protects us from old, partial or edited JSON files.
   */
  function normalizeData(raw) {
    var defaults = createDefaultData();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return defaults;
    }

    var data = Object.assign({}, defaults, raw);

    data.settings = Object.assign({}, defaults.settings, raw.settings || {});
    data.timer = Object.assign({}, defaults.timer, raw.timer || {});

    // These must be arrays. Bad entries are ignored instead of crashing the app.
    [
      "sessions",
      "timetable",
      "goals",
      "revision",
      "mocktests",
      "notes",
      "tasks"
    ].forEach(function (key) {
      data[key] = Array.isArray(raw[key])
        ? raw[key].filter(function (item) {
            return item && typeof item === "object" && !Array.isArray(item);
          })
        : [];
    });

    // Syllabus is an object whose values are arrays.
    data.syllabus = {};
    if (raw.syllabus && typeof raw.syllabus === "object" && !Array.isArray(raw.syllabus)) {
      Object.keys(raw.syllabus).forEach(function (examId) {
        var list = raw.syllabus[examId];
        data.syllabus[examId] = Array.isArray(list)
          ? list.filter(function (item) {
              return item && typeof item === "object" && !Array.isArray(item);
            })
          : [];
      });
    }

    // Keep numbers as numbers. This avoids "120" + 10 becoming "12010".
    data.settings.dailyTargetMinutes = Number(data.settings.dailyTargetMinutes) || 120;
    data.timer.durationSec = Number(data.timer.durationSec) || 25 * 60;
    data.timer.remainingSec = Number(data.timer.remainingSec) || data.timer.durationSec;

    // If a saved timer was running while the browser was closed, pause it safely
    // at zero instead of showing a negative countdown.
    if (data.timer.isRunning && data.timer.endAt && Date.now() >= Number(data.timer.endAt)) {
      data.timer.isRunning = false;
      data.timer.remainingSec = 0;
      data.timer.endAt = null;
    }

    return data;
  }

  /** Load data from localStorage. Never throws. */
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultData();
      return normalizeData(JSON.parse(raw));
    } catch (error) {
      console.warn("Aspirant360 could not read saved data:", error);
      App.storageWarning =
        "Saved data could not be read. A fresh workspace was opened.";
      return createDefaultData();
    }
  }

  /** Save data to localStorage. Returns true when successful. */
  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error("Aspirant360 could not save data:", error);
      return false;
    }
  }

  /** Download every piece of app data as a JSON backup file. */
  function exportToFile(data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json"
    });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    var stamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = "aspirant360-backup-" + stamp + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Give the browser a moment to start the download before freeing the URL.
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /**
   * Read a backup file chosen by the user.
   * Returns a Promise so the settings screen can show success/error messages.
   */
  function importFromFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("Please choose a JSON backup file."));
        return;
      }

      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result));
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("This file does not look like an Aspirant360 backup.");
          }
          if (!parsed.settings && !parsed.sessions && !parsed.syllabus) {
            throw new Error("No Aspirant360 data was found in this file.");
          }
          resolve(normalizeData(parsed));
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = function () {
        reject(new Error("The backup file could not be read."));
      };
      reader.readAsText(file);
    });
  }

  /** Remove all saved app data. */
  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      console.error("Aspirant360 could not clear data:", error);
      return false;
    }
  }

  App.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    createDefaultData: createDefaultData,
    normalizeData: normalizeData,
    load: load,
    save: save,
    exportToFile: exportToFile,
    importFromFile: importFromFile,
    clear: clear
  };
})();
