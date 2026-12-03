(function () {
  "use strict";

  const ADMIN_STATE_KEY = "tabibi_admin_portal_state_v1";

  const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];

  /* -------------------------- STORAGE HELPERS -------------------------- */
  /* Accounts and sessions live in storage.js (TABIBI_AUTH). */

  function getBasePath() {
    return document.body?.dataset?.base || "";
  }

  function getDoctorStatusFromAdmin(email, fallbackStatus) {
    try {
      const raw = localStorage.getItem(ADMIN_STATE_KEY);
      if (!raw) return fallbackStatus;
      const adminState = JSON.parse(raw);
      const requests = Array.isArray(adminState?.doctorRequests)
        ? adminState.doctorRequests
        : [];
      const match = requests.find(
        (r) => String(r.email || "").toLowerCase() === email.toLowerCase(),
      );
      if (match && match.status) {
        return String(match.status).toLowerCase();
      }
    } catch (_) {
      // ignore storage errors
    }
    return fallbackStatus;
  }

  /* Starts the session. A new patient always gets a fresh, independent
   * profile (default avatar, empty fields): nothing is copied from anyone. */
  function startSession(user) {
    TABIBI_AUTH.startSession(user);

    if (user.role === "patient") {
      const db = TABIBI_STORE.readDB();
      if (!db.patients[user.id]) {
        db.patients[user.id] = newPatientProfile(user);
        TABIBI_STORE.writeDB(db);
      }
    }
    if (user.role === "doctor") {
      readDoctorState(user.id); // creates this doctor's own portal on first login
    }
  }

  /* Adds the registration to the admin's review list. Only what the doctor
   * actually submitted is stored; the files themselves are in TABIBI_DOCS
   * (IndexedDB) and `documents` holds their details. Returns false when the
   * admin state could not be written. */
  function syncDoctorRequestToAdmin(doctorUser, reqId, documents) {
    try {
      const raw = localStorage.getItem(ADMIN_STATE_KEY);
      const adminState = raw
        ? JSON.parse(raw)
        : typeof DEFAULT_ADMIN_DATA !== "undefined"
          ? JSON.parse(JSON.stringify(DEFAULT_ADMIN_DATA))
          : {
              doctorRequests: [],
              dashboardStats: { pendingDoctorRequests: 0 },
            };

      if (!Array.isArray(adminState.doctorRequests)) {
        adminState.doctorRequests = [];
      }

      const today = getTodayISO();
      const specialtyText = doctorUser.specialty || "";

      const newRequest = {
        id: reqId,
        userId: doctorUser.id,
        firstName: doctorUser.firstName,
        lastName: doctorUser.lastName,
        name: `Dr. ${doctorUser.firstName} ${doctorUser.lastName}`.trim(),
        specialty: specialtyText,
        specialtyKey: specialtyText.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        email: doctorUser.email,
        licenseNumber: doctorUser.licenseNumber || "",
        submittedOn: today,
        status: "pending",
        reviewedOn: "",
        reviewedBy: "",
        rejectionReason: "",
        adminNote: "",
        documents,
      };

      adminState.doctorRequests.unshift(newRequest);

      if (!Array.isArray(adminState.notifications)) adminState.notifications = [];
      adminState.notifications.unshift({
        id: `anotif-${Date.now()}`,
        category: "doctor-requests",
        title: "New doctor registration",
        message: `${newRequest.name} (${specialtyText}) is waiting for review.`,
        time: "Just now",
        read: false,
        link: `doctor-profile.html?id=${reqId}`,
      });

      if (adminState.dashboardStats) {
        adminState.dashboardStats.pendingDoctorRequests =
          adminState.doctorRequests.filter(
            (r) => r.status === "pending",
          ).length;
      }

      localStorage.setItem(ADMIN_STATE_KEY, JSON.stringify(adminState));
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ------------------------- UI / VALIDATION --------------------------- */

  /* Password fields are wrapped (eye toggle): errors go after the wrapper. */
  function errorAnchor(field) {
    return field.closest(".password-field") || field;
  }

  function getOrCreateFieldError(field) {
    const anchor = errorAnchor(field);
    let next = anchor.nextElementSibling;
    if (next && next.classList.contains("field-error")) {
      return next;
    }
    const msg = document.createElement("p");
    msg.className = "field-error";
    msg.setAttribute("role", "alert");
    msg.hidden = true;
    anchor.insertAdjacentElement("afterend", msg);
    return msg;
  }

  function showFieldError(field, message) {
    const el = getOrCreateFieldError(field);
    field.classList.add("is-invalid");
    el.textContent = message;
    el.hidden = false;
  }

  function clearFieldError(field) {
    field.classList.remove("is-invalid");
    const next = errorAnchor(field).nextElementSibling;
    if (next && next.classList.contains("field-error")) {
      next.textContent = "";
      next.hidden = true;
    }
  }

  function showFormMessage(form, message, type) {
    let box = form.querySelector(".form-message");
    if (!box) {
      box = document.createElement("p");
      box.className = "form-message";
      box.setAttribute("role", "status");
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.insertAdjacentElement("beforebegin", box);
      } else {
        form.appendChild(box);
      }
    }
    box.className = `form-message ${type === "success" ? "form-success" : "form-error"}`;
    box.textContent = message;
    box.hidden = false;
  }

  function clearFormMessage(form) {
    const box = form.querySelector(".form-message");
    if (box) {
      box.textContent = "";
      box.hidden = true;
    }
  }

  function validateField(field, form) {
    clearFieldError(field);
    if (field.disabled) return true;

    const maxMb = typeof MAX_FILE_MB !== "undefined" ? MAX_FILE_MB : 5;

    if (field.type === "file") {
      const files = Array.from(field.files || []);
      if (field.required && files.length === 0) {
        showFieldError(field, "Please upload this document.");
        return false;
      }
      for (const file of files) {
        const lower = file.name.toLowerCase();
        const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
        if (!validExt) {
          showFieldError(field, "Allowed formats: PDF, JPG, or PNG.");
          return false;
        }
        if (file.size > maxMb * 1024 * 1024) {
          showFieldError(field, `Each file must be ${maxMb} MB or smaller.`);
          return false;
        }
      }
      return true;
    }

    const value = field.value.trim();

    if (field.required && !value) {
      showFieldError(field, "This field is required.");
      return false;
    }

    if (!value) return true;

    if (field.type === "email") {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (!emailOk) {
        showFieldError(field, "Enter a valid email address.");
        return false;
      }
    }

    const minLen = Number(field.getAttribute("minlength"));
    if (minLen && value.length < minLen) {
      showFieldError(field, `Must be at least ${minLen} characters.`);
      return false;
    }

    const patternAttr = field.getAttribute("pattern");
    if (patternAttr) {
      const regex = new RegExp(`^(?:${patternAttr})$`, "u");
      if (!regex.test(value)) {
        showFieldError(
          field,
          field.dataset.patternMessage || "Please match the requested format.",
        );
        return false;
      }
    }

    const matchId = field.dataset.match;
    if (matchId) {
      const target = form.querySelector(`#${matchId}`);
      if (target && field.value !== target.value) {
        showFieldError(field, "Passwords do not match.");
        return false;
      }
    }

    return true;
  }

  function validateForm(form) {
    const fields = Array.from(form.querySelectorAll("input, select, textarea"));
    let firstInvalid = null;

    fields.forEach((field) => {
      const ok = validateField(field, form);
      if (!ok && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  /* --------------------------- FORM HANDLERS --------------------------- */

  function t(text) {
    return window.TABIBI_I18N ? window.TABIBI_I18N.t(text) : text;
  }

  async function handleLogin(form) {
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const expectedRole = form.dataset.role || "patient";

    const account = TABIBI_AUTH.findUserByEmail(email);
    if (!account || !(await TABIBI_AUTH.verifyPassword(account, password))) {
      showFormMessage(form, t("Invalid email or password."), "error");
      return;
    }

    // Allow Admin to sign in from the main index.html patient login form
    const allowedRoles =
      expectedRole === "patient" ? ["patient", "admin"] : [expectedRole];

    if (!allowedRoles.includes(account.role)) {
      if (account.role === "doctor") {
        showFormMessage(
          form,
          t("This is a doctor account. Please use the Doctor sign in page."),
          "error",
        );
      } else {
        showFormMessage(
          form,
          t("Please sign in from the main Tabibi sign-in page."),
          "error",
        );
      }
      return;
    }

    // Doctor approval: the account status is authoritative; the admin request
    // is only consulted while the account is still pending.
    if (account.role === "doctor") {
      let currentStatus = account.status || "pending";
      if (currentStatus === "pending") {
        currentStatus = getDoctorStatusFromAdmin(account.email, "pending");
      }

      if (currentStatus === "pending") {
        showFormMessage(
          form,
          t("Your doctor account is still pending license verification."),
          "error",
        );
        return;
      }
      if (currentStatus === "rejected") {
        showFormMessage(
          form,
          t("Your registration was not approved. Please contact Tabibi support."),
          "error",
        );
        return;
      }
      account.status = currentStatus;
    }

    // Upgrade legacy plain-text passwords to a hash on successful login.
    if (!account.passwordHash) {
      await TABIBI_AUTH.setPassword(account, password);
    }
    TABIBI_AUTH.saveUser(account);

    startSession(account);

    const routes =
      typeof ROUTES !== "undefined"
        ? ROUTES
        : {
            patient: "pages/patient/dashboard.html",
            doctor: "pages/doctor/doctor-dashboard.html",
            admin: "pages/admin/dashboard.html",
          };

    const target = routes[account.role] || routes.patient;
    window.location.href = getBasePath() + target;
  }

  async function handlePatientSignup(form) {
    const firstName = form.first_name.value.trim();
    const lastName = form.last_name.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    if (TABIBI_AUTH.findUserByEmail(email)) {
      showFormMessage(
        form,
        t("An account with this email already exists. Try signing in instead."),
        "error",
      );
      return;
    }

    const newPatient = {
      id: TABIBI_AUTH.newUserId("PT"),
      role: "patient",
      firstName,
      lastName,
      email,
      status: "approved",
      createdAt: Date.now(),
    };
    await TABIBI_AUTH.setPassword(newPatient, password);

    if (!TABIBI_AUTH.saveUser(newPatient)) {
      showFormMessage(form, t("Could not create your account: browser storage is full."), "error");
      return;
    }
    startSession(newPatient);

    const routes =
      typeof ROUTES !== "undefined"
        ? ROUTES
        : {
            patient: "pages/patient/dashboard.html",
          };
    window.location.href = getBasePath() + routes.patient;
  }

  async function handleDoctorSignup(form) {
    const firstName = form.first_name.value.trim();
    const lastName = form.last_name.value.trim();
    const specialty = form.specialty.value;
    const licenseNumber = form.license_number.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    if (TABIBI_AUTH.findUserByEmail(email)) {
      showFormMessage(
        form,
        t("An account with this email already exists."),
        "error",
      );
      return;
    }

    const newDoctor = {
      id: TABIBI_AUTH.newUserId("DOC"),
      role: "doctor",
      firstName,
      lastName,
      specialty,
      licenseNumber,
      email,
      status: "pending",
      createdAt: Date.now(),
    };
    const reqId = `req-doc-${Date.now()}`;

    // The real files, kept with their category, request and doctor
    const fileMap = [
      { input: form.license_file, category: "license", label: "Medical license" },
      { input: form.diploma_file, category: "diploma", label: "Medical degree or diploma" },
      { input: form.id_file, category: "id", label: "National ID or passport" },
      { input: form.other_files, category: "other", label: "Other certificates" },
    ];
    const records = [];
    fileMap.forEach(({ input, category, label }) => {
      Array.from((input && input.files) || []).forEach((file) => {
        records.push({
          id: `${reqId}-${category}-${records.length + 1}`,
          requestId: reqId,
          ownerUserId: newDoctor.id,
          category,
          label,
          file,
        });
      });
    });

    if (!window.TABIBI_DOCS) {
      showFormMessage(form, t("Your documents could not be saved in this browser. Please try again."), "error");
      return;
    }
    try {
      await window.TABIBI_DOCS.saveAll(records);
    } catch (err) {
      showFormMessage(
        form,
        t("Your documents could not be saved in this browser (storage is full or unavailable). Please try smaller files or another browser."),
        "error",
      );
      return;
    }

    const documents = records.map((r) => ({
      id: r.id,
      category: r.category,
      typeLabel: r.label,
      fileName: r.file.name,
      fileType: r.file.type || "",
      size: r.file.size,
      uploadedOn: getTodayISO(),
      stored: true,
    }));

    await TABIBI_AUTH.setPassword(newDoctor, password);
    if (!syncDoctorRequestToAdmin(newDoctor, reqId, documents)) {
      await window.TABIBI_DOCS.removeAll(records.map((r) => r.id)).catch(() => {});
      showFormMessage(form, t("Your registration could not be saved in this browser. Please try again."), "error");
      return;
    }
    TABIBI_AUTH.saveUser(newDoctor);

    form.reset();
    showFormMessage(
      form,
      t("Registration received! Your account will be activated once an administrator verifies your documents."),
      "success",
    );
  }

  function handleForgotPassword(form) {
    const email = form.email.value.trim().toLowerCase();
    // Same message whether or not the account exists (no account enumeration).
    showFormMessage(
      form,
      t("If an account exists for this email, a password reset link has been sent."),
      "success",
    );
    if (TABIBI_AUTH.findUserByEmail(email)) form.reset();
  }

  /* --------------------------- INITIALIZATION -------------------------- */

  function populateSpecialties() {
    const select = document.getElementById("specialty");
    if (!select || typeof SPECIALTIES === "undefined") return;

    SPECIALTIES.forEach((spec) => {
      const option = document.createElement("option");
      option.value = spec;
      option.textContent = spec;
      select.appendChild(option);
    });
  }

  function updateBackToSignInLink() {
    const backLink = document.getElementById("back-to-signin");
    if (!backLink) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("role") === "doctor") {
      backLink.href = "doctor-login.html";
    }
  }

  function initForms() {
    const forms = document.querySelectorAll("form[data-form]");
    forms.forEach((form) => {
      form.setAttribute("novalidate", "");

      form.querySelectorAll("input, select").forEach((field) => {
        field.addEventListener("blur", () => validateField(field, form));
        field.addEventListener("input", () => {
          if (field.classList.contains("is-invalid")) {
            validateField(field, form);
          }
          clearFormMessage(form);
        });
      });

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearFormMessage(form);

        if (!validateForm(form)) return;

        const type = form.dataset.form;
        const submitBtn = form.querySelector('button[type="submit"]');
        const run =
          type === "login"
            ? handleLogin
            : type === "signup"
              ? handlePatientSignup
              : type === "doctor-signup"
                ? handleDoctorSignup
                : type === "forgot"
                  ? handleForgotPassword
                  : null;
        if (!run) return;
        if (submitBtn) submitBtn.disabled = true;
        Promise.resolve(run(form))
          .catch((err) => {
            console.error(err);
            showFormMessage(form, t("Something went wrong. Please try again."), "error");
          })
          .finally(() => {
            if (submitBtn) submitBtn.disabled = false;
          });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateSpecialties();
    updateBackToSignInLink();
    initForms();
  });
})();
