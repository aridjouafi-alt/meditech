/* =========================================================================
 * storage.js — single file for ALL storage logic (patient, doctor, admin)
 * Requires data.js to be loaded first.
 *
 * Storage layout (schema v2, everything keyed by user ID):
 *   tabibi_auth_users_v1                     login accounts
 *   currentUser                              the signed-in session
 *   tabibiData                               shared database:
 *       patients{id}, doctors[], appointments[], consultationsHistory[],
 *       prescriptions[], conversations[], notifications[], reviews[],
 *       announcements[]
 *   tabibi_doctor_portal_state_v1:<userId>   one doctor portal per doctor
 *   tabibi_admin_portal_state_v1             admin portal
 *
 * Patient pages keep using getData() / saveData(): getData() returns a view
 * that only contains the signed-in patient's records, and saveData() merges
 * that view back without touching other users' records.
 * ========================================================================= */

const TABIBI_STORAGE_KEY = "tabibiData";
const TABIBI_USER_KEY = "currentUser";
const TABIBI_AUTH_USERS_KEY = "tabibi_auth_users_v1";
const TABIBI_DOCTOR_KEY = "tabibi_doctor_portal_state_v1";
const TABIBI_ADMIN_KEY = "tabibi_admin_portal_state_v1";
const TABIBI_SCHEMA_VERSION = 2;
const DEFAULT_AVATAR = "../../assets/icons/no-profile-picture-icon.svg";

/* Path from the current page to the client/ root ("" or "../../"). */
const TABIBI_ROOT = (() => {
  try {
    const src = document.currentScript && document.currentScript.src;
    if (src) {
      const rootUrl = new URL("../../", src).href;
      const here = window.location.href;
      if (here.startsWith(rootUrl)) {
        const rest = here.slice(rootUrl.length).split(/[?#]/)[0];
        const depth = rest.split("/").length - 1;
        return depth > 0 ? "../".repeat(depth) : "";
      }
    }
  } catch (_) {}
  return /\/pages\//.test(window.location.pathname) ? "../../" : "";
})();

/* ------------------------------ small utils ----------------------------- */

function clone(obj) {
  return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj));
}

function readJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

function cloneDefaultData() {
  return clone(DEFAULT_TABIBI_DATA);
}

function getDoctorById(data, doctorId) {
  return (data.doctors || []).find((doc) => doc.id === doctorId) || null;
}

function getConversationIdForDoctor(doctorId) {
  return "conversation-" + String(doctorId || "").replace(/^doc-/, "");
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

/* "2026-10-24" -> local Date at midnight (never UTC, so no day shift). */
function parseLocalDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/* Local date + "HH:MM" -> timestamp (clinic wall-clock time). */
function localDateTimeMs(iso, hhmm) {
  const d = parseLocalDate(iso);
  if (!d) return NaN;
  const [h, mi] = String(hhmm || "00:00").split(":").map(Number);
  d.setHours(h || 0, mi || 0, 0, 0);
  return d.getTime();
}

function generateId(prefix) {
  const rand =
    window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* Three-way merge of a list of records (by id).
 * base: records as they were when the caller read them
 * current: records in storage now (may contain other people's changes)
 * next: records the caller wants to save
 * Changes made by the caller win; records the caller did not touch keep the
 * newest stored version; records added by others are kept. */
function mergeRecordLists(base, current, next, idKey = "id") {
  const baseMap = new Map((base || []).map((r) => [r[idKey], JSON.stringify(r)]));
  const currentMap = new Map((current || []).map((r) => [r[idKey], r]));
  const nextIds = new Set();
  const result = [];

  (next || []).forEach((rec) => {
    const id = rec[idKey];
    nextIds.add(id);
    const unchanged = baseMap.has(id) && baseMap.get(id) === JSON.stringify(rec);
    if (unchanged) {
      if (currentMap.has(id)) result.push(currentMap.get(id));
      // unchanged by caller but deleted by someone else: stays deleted
    } else {
      result.push(rec);
    }
  });

  const addedByOthers = (current || []).filter((rec) => {
    const id = rec[idKey];
    // not in next and not in base: added by someone else since the caller read
    return !nextIds.has(id) && !baseMap.has(id);
  });

  return addedByOthers.concat(result); // newest first
}

/* ========================================================================
 * AUTH: accounts, sessions, password hashing, role guards
 * ======================================================================== */
const TABIBI_AUTH = (() => {
  function demoUsers() {
    return typeof DEMO_USERS !== "undefined" && Array.isArray(DEMO_USERS)
      ? DEMO_USERS
      : [];
  }

  function loadUsers() {
    const saved = readJSON(TABIBI_AUTH_USERS_KEY, []);
    const byEmail = new Map();
    demoUsers().forEach((u) => byEmail.set(u.email.toLowerCase(), { ...u }));
    if (Array.isArray(saved)) {
      saved.forEach((u) => {
        if (u && u.email) byEmail.set(u.email.toLowerCase(), { ...u });
      });
    }
    return Array.from(byEmail.values());
  }

  function saveUsers(users) {
    return writeJSON(TABIBI_AUTH_USERS_KEY, users);
  }

  function findUserByEmail(email) {
    const clean = String(email || "").trim().toLowerCase();
    return loadUsers().find((u) => u.email.toLowerCase() === clean) || null;
  }

  function findUserById(id) {
    return loadUsers().find((u) => u.id === id) || null;
  }

  function saveUser(user) {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    return saveUsers(users);
  }

  function updateUser(id, patch) {
    const users = loadUsers();
    const user = users.find((u) => u.id === id);
    if (!user) return null;
    Object.assign(user, patch);
    saveUsers(users);
    return user;
  }

  function newUserId(prefix) {
    const ids = new Set(loadUsers().map((u) => u.id));
    let id;
    do {
      id = `${prefix}-${generateId("x").split("-").pop().toUpperCase().slice(0, 8)}`;
    } while (ids.has(id));
    return id;
  }

  async function hashPassword(password) {
    const text = String(password ?? "");
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(`tabibi:${text}`),
      );
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return `sha256:${hex}`;
    }
    return null; // hashing unavailable (insecure context)
  }

  /* Sets the password on a user object: hashed when possible. */
  async function setPassword(user, password) {
    const hashed = await hashPassword(password);
    if (hashed) {
      user.passwordHash = hashed;
      delete user.password;
    } else {
      user.password = password;
      delete user.passwordHash;
    }
    return user;
  }

  async function verifyPassword(user, password) {
    if (!user) return false;
    if (user.passwordHash) {
      return (await hashPassword(password)) === user.passwordHash;
    }
    return typeof user.password === "string" && user.password === password;
  }

  function getSession() {
    return readJSON(TABIBI_USER_KEY, null);
  }

  /* The signed-in user, refreshed from the account list (status etc.). */
  function current() {
    const session = getSession();
    if (!session || !session.id) return null;
    const account = findUserById(session.id);
    if (!account) return null;
    return {
      ...session,
      role: account.role,
      status: account.status || "approved",
      email: account.email,
      firstName: account.firstName || session.firstName || "",
      lastName: account.lastName || session.lastName || "",
    };
  }

  function startSession(user) {
    const sessionUser = {
      id: user.id,
      role: user.role,
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
      email: user.email,
      specialty: user.specialty || "",
      status: user.status || "approved",
      startedAt: Date.now(),
    };
    writeJSON(TABIBI_USER_KEY, sessionUser);
    return sessionUser;
  }

  function logout() {
    localStorage.removeItem(TABIBI_USER_KEY);
  }

  function loginPageFor(role) {
    return role === "doctor"
      ? `${TABIBI_ROOT}pages/public/doctor-login.html`
      : `${TABIBI_ROOT}index.html#sign_in`;
  }

  /* Page guard. Redirects away (and returns null) when the signed-in user may
   * not see this page. options.allowUnapproved lets pending/rejected doctors
   * in (waiting page, logout page). */
  function requireRole(role, options = {}) {
    const user = current();
    const roles = Array.isArray(role) ? role : [role];
    if (!user || !roles.includes(user.role)) {
      window.location.replace(loginPageFor(roles[0]));
      return null;
    }
    if (user.role === "doctor" && user.status !== "approved" && !options.allowUnapproved) {
      window.location.replace(`${TABIBI_ROOT}pages/doctor/doctor-waiting.html`);
      return null;
    }
    return user;
  }

  return {
    loadUsers,
    saveUsers,
    saveUser,
    updateUser,
    findUserByEmail,
    findUserById,
    newUserId,
    hashPassword,
    setPassword,
    verifyPassword,
    getSession,
    current,
    startSession,
    logout,
    loginPageFor,
    requireRole,
  };
})();

function getCurrentUser() {
  return TABIBI_AUTH.getSession();
}

function setCurrentUser(user) {
  return writeJSON(TABIBI_USER_KEY, user);
}

function clearCurrentUser() {
  TABIBI_AUTH.logout();
}

/* ========================================================================
 * SHARED DATABASE (tabibiData, schema v2) + migration from the old format
 * ======================================================================== */

function newPatientProfile(user) {
  return {
    id: user.id,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email || "",
    phone: "",
    dob: "",
    wilaya: "",
    avatar: DEFAULT_AVATAR,
    bloodType: "",
    emergencyContact: "",
    allergies: "",
  };
}

function adminRequestFor(email) {
  const adminState = readJSON(TABIBI_ADMIN_KEY, null) ||
    (typeof DEFAULT_ADMIN_DATA !== "undefined" ? DEFAULT_ADMIN_DATA : null);
  const list = adminState && Array.isArray(adminState.doctorRequests) ? adminState.doctorRequests : [];
  const clean = String(email || "").toLowerCase();
  return list.find((r) => String(r.email || "").toLowerCase() === clean) || null;
}

/* Directory entry (Find a Doctor) for a doctor account, in the same shape as
 * the seed doctors so every patient page can display it. */
function buildDirectoryEntry(user, req) {
  const specialty = (req && req.specialty) || user.specialty || "General Medicine";
  const wilaya = (req && req.wilaya) || "Algiers";
  const name =
    (req && req.name) || `Dr. ${user.firstName || ""} ${user.lastName || ""}`.trim();
  const bio = (req && req.bio) || `${specialty} specialist in ${wilaya}.`;
  const photo =
    req && req.photo && !String(req.photo).includes("no-profile-picture-icon")
      ? req.photo
      : "../../assets/images/doctor1.png";
  const specialtyKey =
    (req && req.specialtyKey) ||
    slugify(specialty).split("-")[0] ||
    "general";
  return {
    id: `doc-${slugify(user.id)}`,
    userId: user.id,
    name,
    specialty,
    specialtyKey,
    wilaya,
    wilayaKey: (req && req.wilayaKey) || slugify(wilaya),
    address: (req && req.clinicAddress) || `Medical Center, ${wilaya}`,
    phone: (req && req.phone) || "",
    avatar: photo,
    rating: 0,
    reviewsCount: 0,
    baseRating: 0,
    baseReviewsCount: 0,
    fee: 2500,
    currency: "DZD",
    availability: ["today", "week"],
    workingDays: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu"],
    timeSlots: ["09:00", "10:00", "11:00", "14:00", "15:00"],
    shortBio: bio,
    fullBio: bio,
    services: [specialty, "Consultation"],
  };
}

/* Links directory doctors to accounts and lists approved doctor accounts
 * that are missing from the directory. Returns true when db changed. */
function ensureDirectoryLinks(db) {
  let changed = false;
  const users = TABIBI_AUTH.loadUsers().filter((u) => u.role === "doctor");

  users.forEach((u) => {
    const fullName = `dr. ${u.firstName || ""} ${u.lastName || ""}`.trim().toLowerCase();
    let entry = db.doctors.find((d) => d.userId === u.id);
    if (!entry) {
      entry = db.doctors.find(
        (d) => !d.userId && String(d.name || "").trim().toLowerCase() === fullName,
      );
      if (entry) {
        entry.userId = u.id;
        changed = true;
      }
    }
    if (!entry && (u.status || "approved") === "approved") {
      const req = adminRequestFor(u.email);
      const fresh = buildDirectoryEntry(u, req);
      // Seed baseline for the demo doctor whose portal comes with reviews
      if (
        typeof DEFAULT_DOCTOR_DATA !== "undefined" &&
        DEFAULT_DOCTOR_DATA.doctor.email.toLowerCase() === u.email.toLowerCase() &&
        DEFAULT_DOCTOR_DATA.reviewsData
      ) {
        fresh.baseRating = Number(DEFAULT_DOCTOR_DATA.reviewsData.average) || 0;
        fresh.baseReviewsCount = Number(DEFAULT_DOCTOR_DATA.reviewsData.totalCount) || 0;
        fresh.rating = fresh.baseRating;
        fresh.reviewsCount = fresh.baseReviewsCount;
      }
      db.doctors.push(fresh);
      changed = true;
    }
  });

  db.doctors.forEach((d) => {
    if (d.baseRating === undefined) {
      d.baseRating = Number(d.rating) || 0;
      d.baseReviewsCount = Number(d.reviewsCount) || 0;
      changed = true;
    }
  });
  return changed;
}

function migrateToV2(raw) {
  const defaults = cloneDefaultData();
  const src = raw && typeof raw === "object" ? raw : defaults;
  const pick = (key) => (Array.isArray(src[key]) ? src[key] : clone(defaults[key]) || []);

  const db = {
    schemaVersion: TABIBI_SCHEMA_VERSION,
    patients: {},
    doctors: pick("doctors"),
    appointments: pick("appointments"),
    consultationsHistory: pick("consultationsHistory"),
    prescriptions: pick("prescriptions"),
    conversations: pick("conversations"),
    notifications: [],
    reviews: [],
    announcements: [],
  };

  // The demo patient always keeps an independent profile.
  const seedPatient = { ...defaults.patient };
  delete seedPatient.password;
  db.patients[seedPatient.id] = seedPatient;

  // The old single "patient" slot belongs to whoever used it last.
  let ownerId = seedPatient.id;
  if (src.patient && src.patient.id) {
    const account = TABIBI_AUTH.findUserByEmail(src.patient.email);
    ownerId = account && account.role === "patient" ? account.id : src.patient.id;
    const profile = { ...src.patient, id: ownerId };
    delete profile.password;
    if (!profile.avatar) profile.avatar = DEFAULT_AVATAR;
    db.patients[ownerId] = profile;
  }

  ["appointments", "consultationsHistory", "prescriptions", "conversations"].forEach((key) => {
    db[key].forEach((rec) => {
      if (!rec.patientId) rec.patientId = ownerId;
    });
  });

  (Array.isArray(src.notifications) ? src.notifications : clone(defaults.notifications)).forEach((n) => {
    const pid = n.recipientId || n.patientId || ownerId;
    db.notifications.push({ ...n, patientId: pid, recipientId: pid, recipientRole: "patient" });
  });

  // Ratings saved on consultations become reviews; the directory baseline is
  // reduced by them so the displayed average stays exactly the same.
  db.consultationsHistory.forEach((h) => {
    if (h.rating === null || h.rating === undefined) return;
    db.reviews.push({
      id: generateId("rev"),
      patientId: h.patientId,
      doctorId: h.doctorId,
      consultationId: h.id,
      rating: Number(h.rating),
      comment: "",
      createdAt: h.date,
    });
  });
  db.doctors.forEach((d) => {
    const mine = db.reviews.filter((r) => r.doctorId === d.id);
    const count = Number(d.reviewsCount) || 0;
    const total = (Number(d.rating) || 0) * count - mine.reduce((s, r) => s + r.rating, 0);
    const baseCount = Math.max(0, count - mine.length);
    d.baseReviewsCount = baseCount;
    d.baseRating = baseCount > 0 ? Math.max(0, total / baseCount) : 0;
  });

  ensureDirectoryLinks(db);
  return db;
}

function normalizeDB(db) {
  [
    "doctors",
    "appointments",
    "consultationsHistory",
    "prescriptions",
    "conversations",
    "notifications",
    "reviews",
    "announcements",
  ].forEach((k) => {
    if (!Array.isArray(db[k])) db[k] = [];
  });
  if (!db.patients || typeof db.patients !== "object") db.patients = {};
  return db;
}

function readDB() {
  const raw = readJSON(TABIBI_STORAGE_KEY, null);
  if (raw && raw.schemaVersion === TABIBI_SCHEMA_VERSION) {
    const db = normalizeDB(raw);
    if (!db.linkedAt || db.linkedUsersCount !== TABIBI_AUTH.loadUsers().length) {
      ensureDirectoryLinks(db);
      db.linkedAt = Date.now();
      db.linkedUsersCount = TABIBI_AUTH.loadUsers().length;
      writeDB(db);
    }
    return db;
  }
  // First run, or data in the old single-patient format: migrate in place.
  if (raw) writeJSON(`${TABIBI_STORAGE_KEY}_v1_backup`, raw);
  const db = migrateToV2(raw);
  db.linkedAt = Date.now();
  db.linkedUsersCount = TABIBI_AUTH.loadUsers().length;
  writeDB(db);
  return db;
}

function writeDB(db) {
  return writeJSON(TABIBI_STORAGE_KEY, db);
}

/* ------------------------- patient-scoped view -------------------------- */

const PATIENT_COLLECTIONS = [
  "appointments",
  "consultationsHistory",
  "prescriptions",
  "conversations",
];
let lastPatientSnapshot = null;

function currentPatientId() {
  const user = TABIBI_AUTH.current();
  return user && user.role === "patient" ? user.id : null;
}

function patientNotificationsOf(db, pid) {
  return db.notifications.filter(
    (n) => n.recipientRole === "patient" && n.recipientId === pid,
  );
}

/* Returns only the signed-in patient's data (plus the doctor directory). */
function getData() {
  const db = readDB();
  const pid = currentPatientId();
  let patient = null;
  if (pid) {
    patient = db.patients[pid];
    if (!patient) {
      const account = TABIBI_AUTH.findUserById(pid);
      patient = newPatientProfile(account || { id: pid });
      db.patients[pid] = patient;
      writeDB(db);
    }
  }

  const view = {
    patient: patient ? clone(patient) : { id: "", firstName: "", lastName: "", avatar: DEFAULT_AVATAR },
    doctors: clone(db.doctors),
    notifications: pid ? clone(patientNotificationsOf(db, pid)) : [],
  };
  PATIENT_COLLECTIONS.forEach((key) => {
    view[key] = pid ? clone(db[key].filter((r) => r.patientId === pid)) : [];
  });

  if (pid) {
    lastPatientSnapshot = {
      pid,
      notifications: clone(view.notifications),
    };
    PATIENT_COLLECTIONS.forEach((key) => {
      lastPatientSnapshot[key] = clone(view[key]);
    });
  }
  return view;
}

/* Merges a patient view back. Only the signed-in patient's records change. */
function saveData(view) {
  const pid = currentPatientId();
  if (!pid || !view || !view.patient || view.patient.id !== pid) {
    console.warn("[Tabibi] saveData refused: no matching patient session.");
    return false;
  }
  const db = readDB();
  const base = lastPatientSnapshot && lastPatientSnapshot.pid === pid ? lastPatientSnapshot : null;

  const profile = { ...view.patient, id: pid };
  delete profile.password;
  db.patients[pid] = profile;

  PATIENT_COLLECTIONS.forEach((key) => {
    const others = db[key].filter((r) => r.patientId !== pid);
    const currentMine = db[key].filter((r) => r.patientId === pid);
    const nextMine = (view[key] || [])
      .map((r) => ({ ...r, patientId: r.patientId || pid }))
      .filter((r) => r.patientId === pid);
    const merged = base
      ? mergeRecordLists(base[key], currentMine, nextMine)
      : nextMine;
    db[key] = merged.concat(others);
  });

  const otherNotifs = db.notifications.filter(
    (n) => !(n.recipientRole === "patient" && n.recipientId === pid),
  );
  const currentNotifs = patientNotificationsOf(db, pid);
  const nextNotifs = (view.notifications || []).map((n) => ({
    ...n,
    patientId: pid,
    recipientId: pid,
    recipientRole: "patient",
  }));
  const mergedNotifs = base
    ? mergeRecordLists(
        base.notifications.map((n) => ({ ...n, patientId: pid, recipientId: pid, recipientRole: "patient" })),
        currentNotifs,
        nextNotifs,
      )
    : nextNotifs;
  db.notifications = mergedNotifs.concat(otherNotifs);

  const ok = writeDB(db);
  if (ok) getData(); // refresh the snapshot
  return ok;
}

function resetData() {
  localStorage.removeItem(TABIBI_STORAGE_KEY);
  return getData();
}

/* ========================================================================
 * DOCTOR PORTAL STATE (one slot per doctor account)
 * ======================================================================== */

/* ---------- doctor working week (Saturday-first, Friday off) ---------- */
const WEEK_DAYS_FULL = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
// Schedule every doctor received before Saturday/Sunday existed
const OLD_DEFAULT_HOURS = JSON.stringify([
  { day: "Monday", enabled: true, start: "09:00", end: "17:00" },
  { day: "Tuesday", enabled: true, start: "09:00", end: "17:00" },
  { day: "Wednesday", enabled: true, start: "09:00", end: "17:00" },
  { day: "Thursday", enabled: true, start: "09:00", end: "16:00" },
  { day: "Friday", enabled: false, start: "09:00", end: "12:00" },
]);

/* Returns the 7-day schedule in Saturday..Friday order. The untouched old
 * default becomes the new default (Sat-Thu, Friday off); a schedule the
 * doctor customised is kept as is, with missing days added as days off. */
function normalizeWorkingHours(list) {
  const current = Array.isArray(list) ? list : [];
  const defaults =
    (typeof DEFAULT_DOCTOR_DATA !== "undefined" && DEFAULT_DOCTOR_DATA.calendar.workingHours) || [];
  const source = current.length === 0 || JSON.stringify(current) === OLD_DEFAULT_HOURS ? defaults : current;
  return WEEK_DAYS_FULL.map((day) => {
    const found = source.find((r) => String(r.day || "").toLowerCase() === day.toLowerCase());
    return found
      ? { day, enabled: Boolean(found.enabled), start: found.start || "09:00", end: found.end || "17:00" }
      : { day, enabled: false, start: "09:00", end: "17:00" };
  });
}

function doctorStateKey(userId) {
  return `${TABIBI_DOCTOR_KEY}:${userId}`;
}

function emptyDoctorState(user) {
  const base = clone(DEFAULT_DOCTOR_DATA);
  const req = user ? adminRequestFor(user.email) : null;
  const name =
    (req && req.name) || `Dr. ${(user && user.firstName) || ""} ${(user && user.lastName) || ""}`.trim();
  base.doctor = {
    name,
    specialty: (req && req.specialty) || (user && user.specialty) || "General Medicine",
    credentials: (req && req.credentials) || "MD",
    photo:
      req && req.photo && !String(req.photo).includes("no-profile-picture-icon")
        ? req.photo
        : "../../assets/images/doctor1.png",
    email: (user && user.email) || "",
    dob: (req && req.dob) || "",
    experience: (req && req.experience) || "",
    city: (req && req.wilaya) || "",
    languages: (req && req.languages) || "",
    bio: (req && req.bio) || "",
    status: user && user.status === "approved" ? "Approved" : "Pending",
    showcase: req && Array.isArray(req.showcase)
      ? req.showcase.map((s, i) => ({ id: `sh-${i + 1}`, ...s }))
      : [],
  };
  base.notifications = [];
  base.todaySchedule = [];
  base.nextPatient = null;
  base.patients = [];
  base.appointmentRequests = [];
  base.upcomingAppointments = [];
  base.prescriptions = [];
  base.announcements = [];
  base.conversations = [];
  base.calendar.weeks = {};
  base.calendar.blockedSlots = [];
  base.dashboardStats.todayAppointments = 0;
  base.dashboardStats.todayNote = "";
  base.dashboardStats.totalPatients = 0;
  base.dashboardStats.totalNote = "";
  base.reviewsData = {
    average: "0.0",
    totalCount: 0,
    breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, percent: 0 })),
    pageSize: 3,
    reviews: [],
  };
  if (base.verification) {
    const approved = user && user.status === "approved";
    base.verification.badgeText = approved ? "Approved" : "Under Review";
    base.verification.badgeClass = approved ? "approved" : "pending";
    base.verification.documents = req && Array.isArray(req.documents)
      ? req.documents.map((d) => ({ ...d }))
      : [];
  }
  return base;
}

/* Loads a doctor's portal state; creates it (or migrates the old shared
 * slot to its owner) the first time. */
function readDoctorState(userId) {
  if (!userId) return null;
  const saved = readJSON(doctorStateKey(userId), null);
  if (saved) return saved;

  const user = TABIBI_AUTH.findUserById(userId);
  let state = null;

  const legacy = readJSON(TABIBI_DOCTOR_KEY, null);
  const legacyOwnerEmail = legacy && legacy.doctor && legacy.doctor.email
    ? String(legacy.doctor.email).toLowerCase()
    : "";
  const db = readDB();
  if (legacy && user && legacyOwnerEmail === user.email.toLowerCase() && !db.legacyDoctorMigrated) {
    state = legacy; // old shared slot goes to its owner (copied, never deleted)
    db.legacyDoctorMigrated = true;
    writeDB(db);
  } else if (
    user &&
    typeof DEFAULT_DOCTOR_DATA !== "undefined" &&
    DEFAULT_DOCTOR_DATA.doctor.email.toLowerCase() === user.email.toLowerCase()
  ) {
    state = clone(DEFAULT_DOCTOR_DATA); // the demo doctor keeps the demo portal
  } else {
    state = emptyDoctorState(user);
  }
  writeJSON(doctorStateKey(userId), state);
  return state;
}

function writeDoctorState(userId, state) {
  return writeJSON(doctorStateKey(userId), state);
}

/* Adds a notification to a doctor's bell without loading their page. */
function pushDoctorNotification(userId, { title, text, href }) {
  if (!userId) return false;
  const state = readDoctorState(userId);
  if (!state) return false;
  if (!Array.isArray(state.notifications)) state.notifications = [];
  state.notifications.unshift({
    id: generateId("dnotif"),
    recipientId: userId,
    title,
    text,
    href: href || "#",
    time: "Just now",
    createdAt: Date.now(),
    unread: true,
  });
  return writeDoctorState(userId, state);
}

/* Adds a notification to a patient's inbox. */
function pushPatientNotification(patientId, { category, title, message, link }) {
  if (!patientId) return false;
  const db = readDB();
  db.notifications.unshift({
    id: generateId("notif"),
    patientId,
    recipientId: patientId,
    recipientRole: "patient",
    category: category || "appointments",
    title,
    message,
    time: "Just now",
    createdAt: Date.now(),
    read: false,
    link: link || "inbox.html",
  });
  return writeDB(db);
}

/* window.TABIBI_DATA: the signed-in doctor's portal state. */
(() => {
  "use strict";
  const session = TABIBI_AUTH.getSession();
  const isDoctor = session && session.role === "doctor";
  const userId = isDoctor ? session.id : null;
  const state = userId ? readDoctorState(userId) : clone(DEFAULT_DOCTOR_DATA);
  let notifSnapshot = clone(state.notifications || []);

  window.TABIBI_DATA = {
    state,
    userId,
    save() {
      if (!userId) return false;
      // Keep notifications other tabs/users added since this page loaded.
      const stored = readJSON(doctorStateKey(userId), null);
      if (stored && Array.isArray(stored.notifications)) {
        state.notifications = mergeRecordLists(
          notifSnapshot,
          stored.notifications,
          state.notifications || [],
        );
      }
      notifSnapshot = clone(state.notifications || []);
      return writeDoctorState(userId, state);
    },
    reload() {
      if (!userId) return;
      const fresh = readJSON(doctorStateKey(userId), null);
      if (fresh && Array.isArray(fresh.notifications)) {
        state.notifications = fresh.notifications;
        notifSnapshot = clone(fresh.notifications);
      }
    },
    reset() {
      if (!userId) return;
      const fresh = emptyDoctorState(TABIBI_AUTH.findUserById(userId));
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      this.save();
    },
  };
})();

/* ========================================================================
 * ADMIN PORTAL STORAGE
 * Exposes window.TABIBI_ADMIN = { state, save(), reset(), ...helpers }
 * ======================================================================== */
(() => {
  "use strict";

  function loadState() {
    const saved = readJSON(TABIBI_ADMIN_KEY, null);
    if (saved) {
      const defaults = clone(DEFAULT_ADMIN_DATA);
      Object.keys(defaults).forEach((k) => {
        if (saved[k] === undefined) saved[k] = defaults[k];
      });
      return saved;
    }
    return clone(DEFAULT_ADMIN_DATA);
  }

  const state = loadState();
  if (state.admin) delete state.admin.password; // credentials live in the account list

  window.TABIBI_ADMIN = {
    state,
    save() {
      return writeJSON(TABIBI_ADMIN_KEY, state);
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
        (r) => r.status === "pending",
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

/* ========================================================================
 * TABIBI_STORE: ID-based queries and the operations that change shared data.
 * Every operation checks who is signed in and what they own.
 * ======================================================================== */
const TABIBI_STORE = (() => {
  const ACTIVE = (a) => a.status !== "cancelled";
  const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function getPatientProfile(patientId) {
    const db = readDB();
    return db.patients[patientId] ? clone(db.patients[patientId]) : null;
  }

  function getPatientName(patientId) {
    const p = getPatientProfile(patientId);
    if (p) return `${p.firstName || ""} ${p.lastName || ""}`.trim() || "Patient";
    const acc = TABIBI_AUTH.findUserById(patientId);
    return acc ? `${acc.firstName} ${acc.lastName}`.trim() : "Patient";
  }

  function getPatientAvatar(patientId) {
    const p = getPatientProfile(patientId);
    return (p && p.avatar) || DEFAULT_AVATAR;
  }

  function getDirectoryDoctorForUser(userId) {
    if (!userId) return null;
    return readDB().doctors.find((d) => d.userId === userId) || null;
  }

  function getDoctorUserIdForDirectory(doctorId) {
    const doc = readDB().doctors.find((d) => d.id === doctorId);
    return doc && doc.userId ? doc.userId : null;
  }

  function blockedSlotsFor(doctorId) {
    const userId = getDoctorUserIdForDirectory(doctorId);
    if (!userId) return [];
    const state = readJSON(doctorStateKey(userId), null);
    return (state && state.calendar && state.calendar.blockedSlots) || [];
  }

  function toMinutes(hhmm) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  /* Working schedule of a directory doctor. A doctor with an account uses
   * the working days, hours and consultation length saved in their own
   * portal (the defaults their calendar shows until they save); directory
   * entries without an account keep their listed days and times. */
  function doctorSchedule(doctorId) {
    const userId = getDoctorUserIdForDirectory(doctorId);
    if (!userId) return null;
    const state = readJSON(doctorStateKey(userId), null);
    const cal = (state && state.calendar) ||
      (typeof DEFAULT_DOCTOR_DATA !== "undefined" ? DEFAULT_DOCTOR_DATA.calendar : null);
    if (!cal) return null;
    return {
      workingHours: normalizeWorkingHours(cal.workingHours),
      step: Math.min(240, Math.max(5, parseInt(cal.slotDuration, 10) || 30)),
    };
  }

  /* Short names of the days a doctor works ("Sat", "Sun", ...) */
  function getWorkingDays(doctorId) {
    const sched = doctorSchedule(doctorId);
    if (sched) return sched.workingHours.filter((d) => d.enabled).map((d) => d.day.slice(0, 3));
    const doc = readDB().doctors.find((d) => d.id === doctorId);
    return doc ? [].concat(doc.workingDays || []) : [];
  }

  /* Free time slots for a doctor on a date. The previous slot of an
   * appointment being moved is ignored through excludeAppointmentId. */
  function getAvailableSlots(doctorId, dateIso, excludeAppointmentId) {
    const db = readDB();
    const doc = db.doctors.find((d) => d.id === doctorId);
    const date = parseLocalDate(dateIso);
    if (!doc || !date) return { slots: [], closed: false, reason: "invalid" };

    const dayName = DAY_NAMES[date.getDay()];
    const sched = doctorSchedule(doctorId);
    let all;
    let step = 0;
    if (sched) {
      // slots every <consultation length> that end within the working hours
      const cfg = sched.workingHours.find((d) => d.day.slice(0, 3) === dayName);
      if (!cfg || !cfg.enabled) return { slots: [], closed: true, reason: "closed" };
      step = sched.step;
      const start = toMinutes(cfg.start);
      const end = toMinutes(cfg.end);
      all = [];
      if (start !== null && end !== null) {
        for (let m = start; m + step <= end; m += step) {
          all.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
        }
      }
    } else {
      const workingDays = Array.isArray(doc.workingDays)
        ? doc.workingDays
        : String(doc.workingDays || "").split(/[^A-Za-z]+/).filter(Boolean);
      if (workingDays.length && !workingDays.includes(dayName)) {
        return { slots: [], closed: true, reason: "closed" };
      }
      all = (doc.timeSlots && doc.timeSlots.length ? doc.timeSlots : doc.slots) ||
        ["09:00", "10:00", "11:00", "14:00", "15:00"];
    }

    const booked = db.appointments.filter(
      (a) =>
        a.doctorId === doctorId &&
        a.date === dateIso &&
        ACTIVE(a) &&
        a.id !== excludeAppointmentId,
    );
    const taken = new Set(booked.map((a) => a.time));
    // an existing appointment that does not start on the grid still occupies its slot
    if (step) {
      booked.forEach((a) => {
        const am = toMinutes(a.time);
        if (am === null) return;
        all.forEach((t) => {
          const m = toMinutes(t);
          if (am >= m && am < m + step) taken.add(t);
        });
      });
    }
    const blocked = blockedSlotsFor(doctorId).filter((b) => (b.isoDate || "") === dateIso);
    const now = Date.now();

    const slots = all.filter((t) => {
      if (taken.has(t)) return false;
      if (localDateTimeMs(dateIso, t) <= now) return false;
      const m = toMinutes(t);
      return !blocked.some((b) => {
        const s = toMinutes(b.from);
        const e = toMinutes(b.to);
        return s !== null && e !== null && m >= s && m < e;
      });
    });
    return { slots, closed: false, reason: slots.length ? "" : "full" };
  }

  function isSlotFree(doctorId, dateIso, time, excludeAppointmentId) {
    return getAvailableSlots(doctorId, dateIso, excludeAppointmentId).slots.includes(time);
  }

  function patientHasClash(patientId, dateIso, time, excludeAppointmentId) {
    return readDB().appointments.some(
      (a) =>
        a.patientId === patientId &&
        a.date === dateIso &&
        a.time === time &&
        ACTIVE(a) &&
        a.id !== excludeAppointmentId,
    );
  }

  /* Rating = seed baseline + real reviews (never re-rounded incrementally). */
  function recomputeDoctorRating(db, doctorId) {
    const doc = db.doctors.find((d) => d.id === doctorId);
    if (!doc) return;
    const real = db.reviews.filter((r) => r.doctorId === doctorId);
    const baseCount = Number(doc.baseReviewsCount) || 0;
    const baseTotal = (Number(doc.baseRating) || 0) * baseCount;
    const count = baseCount + real.length;
    const total = baseTotal + real.reduce((s, r) => s + Number(r.rating), 0);
    doc.reviewsCount = count;
    doc.rating = count > 0 ? Number((total / count).toFixed(1)) : 0;
  }

  /* ---------------------------- appointments --------------------------- */

  function bookAppointment({ doctorId, date, time, visitType, reason }) {
    const pid = currentPatientId();
    if (!pid) return { ok: false, error: "auth" };
    const db = readDB();
    const doc = db.doctors.find((d) => d.id === doctorId);
    if (!doc) return { ok: false, error: "doctor" };
    if (!isSlotFree(doctorId, date, time)) return { ok: false, error: "taken" };
    if (patientHasClash(pid, date, time)) return { ok: false, error: "clash" };

    const apt = {
      id: generateId("apt"),
      patientId: pid,
      doctorId,
      date,
      time,
      visitType,
      reason,
      fee: doc.fee,
      status: "pending",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const fresh = readDB();
    fresh.appointments.unshift(apt);
    writeDB(fresh);

    pushPatientNotification(pid, {
      category: "appointments",
      title: `Appointment requested with ${doc.name}`,
      message: `Your ${doc.specialty} request for ${formatDateDMY(date)} at ${time} in ${doc.wilaya} has been submitted.`,
      link: "appointments.html",
    });
    if (window.TABIBI_SYNC) window.TABIBI_SYNC.onPatientBookedAppointment(apt);
    return { ok: true, appointment: apt, doctor: doc };
  }

  function rescheduleAppointment(appointmentId, newDate, newTime) {
    const pid = currentPatientId();
    if (!pid) return { ok: false, error: "auth" };
    const db = readDB();
    const apt = db.appointments.find((a) => a.id === appointmentId);
    if (!apt || apt.patientId !== pid) return { ok: false, error: "not-found" };
    if (!["pending", "confirmed"].includes(apt.status)) return { ok: false, error: "status" };
    if (!parseLocalDate(newDate) || newDate < getTodayISO()) return { ok: false, error: "past" };
    if (apt.date === newDate && apt.time === newTime) return { ok: false, error: "same" };
    if (!isSlotFree(apt.doctorId, newDate, newTime, apt.id)) return { ok: false, error: "taken" };
    if (patientHasClash(pid, newDate, newTime, apt.id)) return { ok: false, error: "clash" };

    const old = { date: apt.date, time: apt.time };
    apt.date = newDate;
    apt.time = newTime;
    apt.status = "pending"; // the doctor confirms the new time
    apt.updatedAt = Date.now();
    apt.rescheduledFrom = old;
    writeDB(db);

    const doc = db.doctors.find((d) => d.id === apt.doctorId);
    pushPatientNotification(pid, {
      category: "appointments",
      title: `Appointment rescheduled with ${doc ? doc.name : "your doctor"}`,
      message: `Moved from ${formatDateDMY(old.date)} at ${old.time} to ${formatDateDMY(newDate)} at ${newTime}. Waiting for the doctor's confirmation.`,
      link: "appointments.html",
    });
    if (window.TABIBI_SYNC) window.TABIBI_SYNC.onPatientRescheduledAppointment(apt, old);
    return { ok: true, appointment: apt };
  }

  function cancelAppointment(appointmentId) {
    const pid = currentPatientId();
    if (!pid) return { ok: false, error: "auth" };
    const db = readDB();
    const apt = db.appointments.find((a) => a.id === appointmentId);
    if (!apt || apt.patientId !== pid) return { ok: false, error: "not-found" };
    apt.status = "cancelled";
    apt.cancelledBy = "patient";
    apt.updatedAt = Date.now();
    writeDB(db);
    const doc = db.doctors.find((d) => d.id === apt.doctorId);
    pushPatientNotification(pid, {
      category: "appointments",
      title: `Appointment cancelled with ${doc ? doc.name : "Doctor"}`,
      message: `Your appointment scheduled for ${formatDateDMY(apt.date)} at ${apt.time} was cancelled.`,
      link: "appointments.html",
    });
    if (window.TABIBI_SYNC) window.TABIBI_SYNC.onPatientCancelledAppointment(apt);
    return { ok: true, appointment: apt, doctor: doc };
  }

  /* All shared appointments of the signed-in doctor. */
  function getDoctorAppointments(userId) {
    const dir = getDirectoryDoctorForUser(userId);
    if (!dir) return [];
    return readDB().appointments.filter((a) => a.doctorId === dir.id);
  }

  /* ------------------------------ reviews ------------------------------ */

  function submitReview(consultationId, rating, comment) {
    const pid = currentPatientId();
    if (!pid) return { ok: false, error: "auth" };
    const score = Number(rating);
    if (!Number.isInteger(score) || score < 1 || score > 5) return { ok: false, error: "rating" };
    const text = String(comment || "").trim().slice(0, 500);

    const db = readDB();
    const item = db.consultationsHistory.find((h) => h.id === consultationId);
    if (!item || item.patientId !== pid) return { ok: false, error: "not-found" };
    if (item.status !== "completed") return { ok: false, error: "not-completed" };

    let review = db.reviews.find(
      (r) => r.patientId === pid && r.consultationId === consultationId,
    );
    const isUpdate = Boolean(review);
    if (review) {
      review.rating = score;
      review.comment = text;
      review.updatedAt = Date.now();
    } else {
      review = {
        id: generateId("rev"),
        patientId: pid,
        doctorId: item.doctorId,
        consultationId,
        rating: score,
        comment: text,
        createdAt: getTodayISO(),
      };
      db.reviews.unshift(review);
    }
    item.rating = score;
    item.reviewComment = text;
    recomputeDoctorRating(db, item.doctorId);
    writeDB(db);

    if (window.TABIBI_SYNC) window.TABIBI_SYNC.onPatientSubmittedReview(review, isUpdate);
    return { ok: true, review, isUpdate, doctor: db.doctors.find((d) => d.id === item.doctorId) };
  }

  function getDoctorReviews(userId) {
    const dir = getDirectoryDoctorForUser(userId);
    if (!dir) return [];
    return readDB().reviews.filter((r) => r.doctorId === dir.id);
  }

  /* --------------------------- announcements --------------------------- */

  function canPublish() {
    const user = TABIBI_AUTH.current();
    return user && user.role === "doctor" && user.status === "approved" ? user : null;
  }

  function listAnnouncements() {
    return clone(readDB().announcements);
  }

  function listMyAnnouncements() {
    const user = canPublish();
    if (!user) return [];
    return listAnnouncements().filter((a) => a.authorId === user.id);
  }

  function publishAnnouncement({ category, categoryLabel, title, message }) {
    const user = canPublish();
    if (!user) return { ok: false, error: "auth" };
    const db = readDB();
    const dir = db.doctors.find((d) => d.userId === user.id);
    const state = readJSON(doctorStateKey(user.id), null);
    const authorName = (state && state.doctor && state.doctor.name) ||
      (dir && dir.name) || `Dr. ${user.firstName} ${user.lastName}`;
    const now = new Date();
    const ann = {
      id: generateId("ann"),
      authorId: user.id,
      authorName,
      authorPhoto: (dir && dir.avatar) || (state && state.doctor && state.doctor.photo) || "",
      authorSpecialty: (dir && dir.specialty) || "",
      category,
      categoryLabel,
      isoDate: getTodayISO(),
      displayDate: new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now),
      title,
      message,
      createdAt: now.getTime(),
    };
    db.announcements.unshift(ann);
    return writeDB(db) ? { ok: true, announcement: ann } : { ok: false, error: "storage" };
  }

  function updateAnnouncement(id, patch) {
    const user = canPublish();
    if (!user) return { ok: false, error: "auth" };
    const db = readDB();
    const ann = db.announcements.find((a) => a.id === id);
    if (!ann || ann.authorId !== user.id) return { ok: false, error: "not-found" };
    ["category", "categoryLabel", "title", "message"].forEach((k) => {
      if (patch[k] !== undefined) ann[k] = patch[k];
    });
    ann.updatedAt = Date.now();
    return writeDB(db) ? { ok: true, announcement: ann } : { ok: false, error: "storage" };
  }

  function deleteAnnouncement(id) {
    const user = canPublish();
    if (!user) return { ok: false, error: "auth" };
    const db = readDB();
    const idx = db.announcements.findIndex((a) => a.id === id);
    if (idx === -1 || db.announcements[idx].authorId !== user.id) {
      return { ok: false, error: "not-found" };
    }
    const [removed] = db.announcements.splice(idx, 1);
    return writeDB(db) ? { ok: true, announcement: removed } : { ok: false, error: "storage" };
  }

  /* Moves announcements kept in an old doctor portal into the shared list. */
  function importDoctorAnnouncements(userId, list) {
    if (!userId || !Array.isArray(list) || list.length === 0) return;
    const db = readDB();
    const dir = db.doctors.find((d) => d.userId === userId);
    const state = readJSON(doctorStateKey(userId), null);
    list.forEach((a) => {
      if (db.announcements.some((x) => x.id === a.id && x.authorId === userId)) return;
      db.announcements.push({
        ...a,
        authorId: userId,
        authorName: (state && state.doctor && state.doctor.name) || (dir && dir.name) || "",
        authorPhoto: (dir && dir.avatar) || "",
        authorSpecialty: (dir && dir.specialty) || "",
        createdAt: localDateTimeMs(a.isoDate, "00:00") || Date.now(),
      });
    });
    writeDB(db);
  }

  return {
    readDB,
    writeDB,
    getPatientProfile,
    getPatientName,
    getPatientAvatar,
    getDirectoryDoctorForUser,
    getDoctorUserIdForDirectory,
    getAvailableSlots,
    getWorkingDays,
    isSlotFree,
    patientHasClash,
    recomputeDoctorRating,
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    getDoctorAppointments,
    submitReview,
    getDoctorReviews,
    listAnnouncements,
    listMyAnnouncements,
    publishAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    importDoctorAnnouncements,
    pushPatientNotification,
    pushDoctorNotification,
  };
})();
