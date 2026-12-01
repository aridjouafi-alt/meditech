/* =========================================================================
 * storage.js — single file for ALL storage logic (patient, doctor, admin)
 * Requires data.js to be loaded first.
 * ========================================================================= */

/* ---------------------------- PATIENT STORAGE ---------------------------- */
const TABIBI_STORAGE_KEY = "tabibiData";
const TABIBI_USER_KEY = "currentUser";

function cloneDefaultData() {
  return JSON.parse(JSON.stringify(DEFAULT_TABIBI_DATA));
}

function getData() {
  try {
    const raw = localStorage.getItem(TABIBI_STORAGE_KEY);
    if (!raw) {
      const initial = cloneDefaultData();
      saveData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const defaults = cloneDefaultData();
    return {
      patient: parsed.patient || defaults.patient,
      doctors: Array.isArray(parsed.doctors) ? parsed.doctors : defaults.doctors,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : defaults.appointments,
      consultationsHistory: Array.isArray(parsed.consultationsHistory)
        ? parsed.consultationsHistory
        : defaults.consultationsHistory,
      prescriptions: Array.isArray(parsed.prescriptions)
        ? parsed.prescriptions
        : defaults.prescriptions,
      conversations: Array.isArray(parsed.conversations)
        ? parsed.conversations
        : defaults.conversations,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : defaults.notifications,
    };
  } catch (err) {
    const fallback = cloneDefaultData();
    saveData(fallback);
    return fallback;
  }
}

function saveData(data) {
  try {
    localStorage.setItem(TABIBI_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    return false;
  }
}

function resetData() {
  const fresh = cloneDefaultData();
  saveData(fresh);
  return fresh;
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem(TABIBI_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function setCurrentUser(user) {
  try {
    localStorage.setItem(TABIBI_USER_KEY, JSON.stringify(user));
    return true;
  } catch (err) {
    return false;
  }
}

function clearCurrentUser() {
  localStorage.removeItem(TABIBI_USER_KEY);
}

function getDoctorById(data, doctorId) {
  return data.doctors.find((doc) => doc.id === doctorId) || null;
}

function getConversationIdForDoctor(doctorId) {
  return "conversation-" + doctorId.replace(/^doc-/, "");
}

function formatDateDMY(isoDate) {
  if (!isoDate || typeof isoDate !== "string") return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentTimeHM() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* =========================================================================
 * DOCTOR PORTAL STORAGE  (was inside doctor-data.js)
 * Exposes window.TABIBI_DATA = { state, save(), reset() } — same API as before
 * ========================================================================= */
(() => {
  "use strict";

  const DOCTOR_STORAGE_KEY = "tabibi_doctor_portal_state_v1";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = window.sessionStorage.getItem(DOCTOR_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (_) {
      // Ignore storage restrictions
    }
    return clone(DEFAULT_DOCTOR_DATA);
  }

  const state = loadState();

  window.TABIBI_DATA = {
    state,
    save() {
      try {
        window.sessionStorage.setItem(DOCTOR_STORAGE_KEY, JSON.stringify(state));
      } catch (_) {
        // Ignore storage restrictions
      }
    },
    reset() {
      const fresh = clone(DEFAULT_DOCTOR_DATA);
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      this.save();
    },
  };
})();

/* =========================================================================
 * ADMIN PORTAL STORAGE
 * Exposes window.TABIBI_ADMIN = { state, save(), reset(), ...helpers }
 * ========================================================================= */
(() => {
  "use strict";

  const ADMIN_STORAGE_KEY = "tabibi_admin_portal_state_v1";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = window.localStorage.getItem(ADMIN_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Fill in any section that is missing in older saved states
        const defaults = clone(DEFAULT_ADMIN_DATA);
        Object.keys(defaults).forEach((k) => {
          if (parsed[k] === undefined) parsed[k] = defaults[k];
        });
        return parsed;
      }
    } catch (_) {
      // Ignore storage restrictions
    }
    return clone(DEFAULT_ADMIN_DATA);
  }

  const state = loadState();

  window.TABIBI_ADMIN = {
    state,
    save() {
      try {
        window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (_) {
        return false;
      }
    },
    reset() {
      const fresh = clone(DEFAULT_ADMIN_DATA);
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      this.save();
    },
    getDoctorRequestById(id) {
      return state.doctorRequests.find((r) => r.id === id) || null;
    },
    setDoctorRequestStatus(id, status, { reason = "", note = "" } = {}) {
      const req = this.getDoctorRequestById(id);
      if (!req) return false;
      req.status = status;
      req.reviewedOn = getTodayISO();
      req.reviewedBy = state.admin.id;
      req.rejectionReason = status === "rejected" ? reason : "";
      req.adminNote = note;
      state.dashboardStats.pendingDoctorRequests = state.doctorRequests.filter(
        (r) => r.status === "pending"
      ).length;
      return this.save();
    },
    markNotificationRead(id) {
      const n = state.notifications.find((x) => x.id === id);
      if (n) n.read = true;
      return this.save();
    },
    markAllNotificationsRead() {
      state.notifications.forEach((n) => {
        n.read = true;
      });
      return this.save();
    },
  };
})();
