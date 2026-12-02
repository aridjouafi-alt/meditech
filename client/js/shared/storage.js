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
      const saved = window.localStorage.getItem(DOCTOR_STORAGE_KEY);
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
        window.localStorage.setItem(DOCTOR_STORAGE_KEY, JSON.stringify(state));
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
const TABIBI_SYNC = {
  onPatientBookedAppointment(appointment, doctor, patient) {
    if (typeof TABIBI_DATA === "undefined") return;
    const state = TABIBI_DATA.state;
    const fullName = `${patient.firstName} ${patient.lastName}`.trim();
    const patientPhoto =
      patient.avatar && !patient.avatar.includes("no-profile-picture-icon")
        ? patient.avatar
        : "../../assets/images/sick1.png";

    state.appointmentRequests.unshift({
      id: `req-${Date.now()}`,
      sharedAppointmentId: appointment.id,
      patientName: fullName,
      patientEmail: patient.email,
      photo: patientPhoto,
      date: appointment.date,
      time: appointment.time,
      dateTime: `${appointment.date}, ${appointment.time}`,
      reason: appointment.reason || "General Consultation",
      visitCategory:
        appointment.visitType === "follow-up" ? "followup" : "new",
    });

    if (!state.patients.some((p) => p.name.toLowerCase() === fullName.toLowerCase())) {
      state.patients.unshift({
        id: patient.id || `pat-${Date.now()}`,
        name: fullName,
        photo: patientPhoto,
        age: 30,
        gender: "Patient",
        phone: patient.phone || "",
        bloodType: patient.bloodType || "O+",
        lastVisit: appointment.date,
        diagnosis: appointment.reason || "Consultation",
      });
    }

    state.notifications.unshift({
      id: `doc-notif-${Date.now()}`,
      type: "appointment",
      title: `New booking from ${fullName}`,
      text: `(${appointment.date} at ${appointment.time})`,
      href: "doctor-appointments.html",
      time: "Just now",
      unread: true,
    });
    TABIBI_DATA.save();
  },

  onDoctorAppointmentAction(sharedAppointmentId, newStatus, doctorName) {
    if (!sharedAppointmentId) return;
    const pData = getData();
    const apt = pData.appointments.find((a) => a.id === sharedAppointmentId);
    if (!apt) return;

    apt.status = newStatus;
    pData.notifications.unshift({
      id: generateId("notif"),
      patientId: pData.patient.id,
      category: "appointments",
      title:
        newStatus === "confirmed"
          ? `Appointment confirmed by ${doctorName}`
          : `Appointment declined by ${doctorName}`,
      message: `Your visit on ${formatDateDMY(apt.date)} at ${apt.time} is now ${newStatus}.`,
      time: "Just now",
      read: false,
      link: "appointments.html",
    });
    saveData(pData);
  },

  onPatientSentMessage(doctor, patient, text, timeStr) {
    if (typeof TABIBI_DATA === "undefined") return;
    const state = TABIBI_DATA.state;
    const fullName = `${patient.firstName} ${patient.lastName}`.trim();

    let conv = state.conversations.find(
      (c) => c.patientName.toLowerCase() === fullName.toLowerCase()
    );
    if (!conv) {
      conv = {
        id: `dconv-${Date.now()}`,
        patientName: fullName,
        patientInfo: `Patient • ${patient.wilaya || "Algeria"}`,
        unread: 0,
        messages: [],
      };
      state.conversations.unshift(conv);
    }
    conv.unread = (conv.unread || 0) + 1;
    conv.messages.push({ sender: "patient", text, time: timeStr });
    TABIBI_DATA.save();
  },

  onDoctorSentMessage(docConv, doctor, text, timeStr) {
    const pData = getData();
    let doc = pData.doctors.find(
      (d) => d.name.toLowerCase() === doctor.name.toLowerCase()
    );
    if (!doc && pData.doctors.length) doc = pData.doctors[0];
    if (!doc) return;

    let conv = pData.conversations.find((c) => c.doctorId === doc.id);
    if (!conv) {
      conv = { id: getConversationIdForDoctor(doc.id), doctorId: doc.id, unreadCount: 0, messages: [] };
      pData.conversations.unshift(conv);
    }
    conv.unreadCount = (conv.unreadCount || 0) + 1;
    conv.messages.push({
      id: generateId("msg"),
      sender: "doctor",
      text,
      time: timeStr,
    });
    pData.notifications.unshift({
      id: generateId("notif"),
      patientId: pData.patient.id,
      category: "messages",
      title: `New message from ${doc.name}`,
      message: text,
      time: "Just now",
      read: false,
      link: `chat.html#${conv.id}`,
    });
    saveData(pData);
  },

  onDoctorCreatedPrescription(rx, doctor) {
    const pData = getData();
    let doc = pData.doctors.find(
      (d) => d.name.toLowerCase() === doctor.name.toLowerCase()
    );
    if (!doc && pData.doctors.length) doc = pData.doctors[0];

    pData.prescriptions.unshift({
      id: rx.id || `RX-${Date.now().toString().slice(-4)}`,
      patientId: pData.patient.id,
      doctorId: doc ? doc.id : "doc-1",
      date: rx.date || getTodayISO(),
      status: "active",
      medications: (rx.medications || []).map((m) => ({
        name: m.name,
        dosage: `${m.dosage || ""} ${m.frequency || ""} ${m.duration || ""}`.trim(),
      })),
    });

    pData.notifications.unshift({
      id: generateId("notif"),
      patientId: pData.patient.id,
      category: "prescriptions",
      title: `New prescription from ${doctor.name}`,
      message: `Prescription ${rx.id} has been added to your medical record.`,
      time: "Just now",
      read: false,
      link: "prescriptions.html",
    });
    saveData(pData);
  },

  onAdminDoctorDecision(req, status) {
    // 1. Update auth account status
    try {
      const users = JSON.parse(localStorage.getItem("tabibi_auth_users_v1") || "[]");
      const u = users.find((x) => x.email.toLowerCase() === req.email.toLowerCase());
      if (u) {
        u.status = status;
        localStorage.setItem("tabibi_auth_users_v1", JSON.stringify(users));
      }
    } catch {}

    // 2. If approved, add to Patient's Find a Doctor directory
    if (status === "approved") {
      const pData = getData();
      const exists = pData.doctors.some(
        (d) => d.name.toLowerCase() === req.name.toLowerCase()
      );
      if (!exists) {
        const defaultDocPhoto = "../../assets/images/doctor1.png";
        const chosenPhoto =
          req.photo && !req.photo.includes("no-profile-picture-icon")
            ? req.photo
            : defaultDocPhoto;
        pData.doctors.push({
          id: `doc-${Date.now()}`,
          name: req.name,
          specialty: req.specialty,
          specialtyKey: req.specialty.toLowerCase().split(" ")[0],
          wilaya: req.wilaya,
          address: `Medical Center, ${req.wilaya}`,
          phone: req.phone || "+213 550 00 00 00",
          fee: 3000,
          currency: "DZD",
          rating: 4.8,
          reviewsCount: 1,
          avatar: chosenPhoto,
          availability: ["today", "week"],
          workingDays: "Sun - Thu",
          slots: ["09:00", "10:30", "14:00", "16:00"],
          bio: req.about || `${req.specialty} specialist in ${req.wilaya}.`,
          tags: [req.specialty, "Consultation"],
        });
        saveData(pData);
      }
    }
  },
};
