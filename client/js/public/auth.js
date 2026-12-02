(function () {
  "use strict";

  const AUTH_USERS_KEY = "tabibi_auth_users_v1";
  const CURRENT_USER_KEY = "currentUser";
  const PATIENT_DATA_KEY = "tabibiData";
  const DOCTOR_STATE_KEY = "tabibi_doctor_portal_state_v1";
  const ADMIN_STATE_KEY = "tabibi_admin_portal_state_v1";

  const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];

  /* -------------------------- STORAGE HELPERS -------------------------- */

  function getBasePath() {
    return document.body?.dataset?.base || "";
  }

  function loadUsers() {
    let saved = [];
    try {
      const raw = localStorage.getItem(AUTH_USERS_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {
      saved = [];
    }

    const demoList = Array.isArray(window.DEMO_USERS)
      ? window.DEMO_USERS
      : typeof DEMO_USERS !== "undefined"
        ? DEMO_USERS
        : [];

    const byEmail = new Map();
    demoList.forEach((u) => byEmail.set(u.email.toLowerCase(), { ...u }));
    if (Array.isArray(saved)) {
      saved.forEach((u) => {
        if (u && u.email) byEmail.set(u.email.toLowerCase(), { ...u });
      });
    }
    return Array.from(byEmail.values());
  }

  function saveUser(user) {
    const users = loadUsers();
    const emailLower = user.email.toLowerCase();
    const index = users.findIndex((u) => u.email.toLowerCase() === emailLower);
    if (index >= 0) {
      users[index] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
  }

  function findUserByEmail(email) {
    const clean = String(email || "")
      .trim()
      .toLowerCase();
    return loadUsers().find((u) => u.email.toLowerCase() === clean) || null;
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
    };

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));

    if (user.role === "patient") {
      try {
        const raw = localStorage.getItem(PATIENT_DATA_KEY);
        const baseData = raw
          ? JSON.parse(raw)
          : typeof DEFAULT_TABIBI_DATA !== "undefined"
            ? JSON.parse(JSON.stringify(DEFAULT_TABIBI_DATA))
            : { patient: {} };

        baseData.patient = {
          ...(baseData.patient || {}),
          id: user.id || baseData.patient?.id || "PT-NEW",
          firstName: user.firstName || baseData.patient?.firstName || "",
          lastName: user.lastName || baseData.patient?.lastName || "",
          email: user.email,
          password: user.password || baseData.patient?.password || "",
        };

        localStorage.setItem(PATIENT_DATA_KEY, JSON.stringify(baseData));
      } catch (_) {}
    }
    if (user.role === "doctor") {
      try {
        const raw = localStorage.getItem(DOCTOR_STATE_KEY);
        const baseDoc = raw
          ? JSON.parse(raw)
          : typeof DEFAULT_DOCTOR_DATA !== "undefined"
            ? JSON.parse(JSON.stringify(DEFAULT_DOCTOR_DATA))
            : { doctor: {} };

        // Only populate if she isn't already the active stored doctor (preserves saved profile edits)
        if (baseDoc.doctor?.email?.toLowerCase() !== user.email.toLowerCase()) {
          const adminRaw = localStorage.getItem(ADMIN_STATE_KEY);
          const adminState = adminRaw
            ? JSON.parse(adminRaw)
            : typeof DEFAULT_ADMIN_DATA !== "undefined"
              ? DEFAULT_ADMIN_DATA
              : null;

          const storedDoc = adminState?.doctorRequests?.find(
            (d) =>
              String(d.email || "").toLowerCase() === user.email.toLowerCase(),
          );

          const fullName =
            storedDoc?.name ||
            `Dr. ${user.firstName || ""} ${user.lastName || ""}`.trim();

          baseDoc.doctor = {
            ...(baseDoc.doctor || {}),
            ...(storedDoc || {}),
            name: fullName,
            email: user.email,
            specialty:
              storedDoc?.specialty ||
              user.specialty ||
              baseDoc.doctor?.specialty ||
              "General Medicine",
            city: storedDoc?.wilaya || baseDoc.doctor?.city || "Algiers",
            status: "Approved",
          };
        }

        localStorage.setItem(DOCTOR_STATE_KEY, JSON.stringify(baseDoc));
      } catch (_) {}
    }
  }

  function syncDoctorRequestToAdmin(doctorUser, fileNames) {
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

      const today = new Date().toISOString().slice(0, 10);
      const reqId = `req-doc-${Date.now()}`;
      const specialtyText = doctorUser.specialty || "General Medicine";

      const newRequest = {
        id: reqId,
        name: `Dr. ${doctorUser.firstName} ${doctorUser.lastName}`.trim(),
        specialty: specialtyText,
        specialtyKey: specialtyText.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        credentials: "MD",
        photo: "../../assets/icons/no-profile-picture-icon.svg",
        email: doctorUser.email,
        phone: "Not provided",
        dob: "",
        experience: "1",
        wilaya: "Algiers",
        wilayaKey: "algiers",
        clinicAddress: "Pending verification",
        languages: "Arabic, French",
        licenseNumber: doctorUser.licenseNumber || "",
        bio: "Newly registered physician awaiting license verification.",
        submittedOn: today,
        status: "pending",
        reviewedOn: "",
        reviewedBy: "",
        rejectionReason: "",
        adminNote: "",
        documents: fileNames.map((doc, idx) => ({
          id: `${reqId}-doc-${idx + 1}`,
          typeLabel: doc.label,
          fileName: doc.name,
          uploadedOn: today,
          url: "#",
        })),
      };

      adminState.doctorRequests.unshift(newRequest);

      if (adminState.dashboardStats) {
        adminState.dashboardStats.pendingDoctorRequests =
          adminState.doctorRequests.filter(
            (r) => r.status === "pending",
          ).length;
      }

      localStorage.setItem(ADMIN_STATE_KEY, JSON.stringify(adminState));
    } catch (_) {
      // ignore storage errors
    }
  }

  /* ------------------------- UI / VALIDATION --------------------------- */

  function getOrCreateFieldError(field) {
    let next = field.nextElementSibling;
    if (next && next.classList.contains("field-error")) {
      return next;
    }
    const msg = document.createElement("p");
    msg.className = "field-error";
    msg.setAttribute("role", "alert");
    msg.hidden = true;
    field.insertAdjacentElement("afterend", msg);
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
    const next = field.nextElementSibling;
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

  function handleLogin(form) {
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const expectedRole = form.dataset.role || "patient";

    const account = findUserByEmail(email);
    if (!account || account.password !== password) {
      showFormMessage(form, "Invalid email or password.", "error");
      return;
    }

    // Allow Admin to sign in from the main index.html patient login form
    const allowedRoles =
      expectedRole === "patient" ? ["patient", "admin"] : [expectedRole];

    if (!allowedRoles.includes(account.role)) {
      if (account.role === "doctor") {
        showFormMessage(
          form,
          "This is a doctor account. Please use the Doctor sign in page.",
          "error",
        );
      } else {
        showFormMessage(
          form,
          "Please sign in from the main Tabibi sign-in page.",
          "error",
        );
      }
      return;
    }

    // Check doctor approval status (including updates made in the Admin Portal)
    if (account.role === "doctor") {
      const currentStatus = getDoctorStatusFromAdmin(
        account.email,
        account.status || "pending",
      );

      if (currentStatus === "pending") {
        showFormMessage(
          form,
          "Your doctor account is still pending license verification.",
          "error",
        );
        return;
      }
      if (currentStatus === "rejected") {
        showFormMessage(
          form,
          "Your registration was not approved. Please contact Tabibi support.",
          "error",
        );
        return;
      }
      account.status = currentStatus;
    }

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

  function handlePatientSignup(form) {
    const firstName = form.first_name.value.trim();
    const lastName = form.last_name.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    if (findUserByEmail(email)) {
      showFormMessage(
        form,
        "An account with this email already exists. Try signing in instead.",
        "error",
      );
      return;
    }

    const newPatient = {
      id: `PT-${Math.floor(1000 + Math.random() * 9000)}`,
      role: "patient",
      firstName,
      lastName,
      email,
      password,
      status: "approved",
    };

    saveUser(newPatient);
    startSession(newPatient);

    const routes =
      typeof ROUTES !== "undefined"
        ? ROUTES
        : {
            patient: "pages/patient/dashboard.html",
          };
    window.location.href = getBasePath() + routes.patient;
  }

  function handleDoctorSignup(form) {
    const firstName = form.first_name.value.trim();
    const lastName = form.last_name.value.trim();
    const specialty = form.specialty.value;
    const licenseNumber = form.license_number.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    if (findUserByEmail(email)) {
      showFormMessage(
        form,
        "An account with this email already exists.",
        "error",
      );
      return;
    }

    const uploadedDocs = [];
    const fileMap = [
      { input: form.license_file, label: "Medical License" },
      { input: form.diploma_file, label: "Medical Degree / Diploma" },
      { input: form.id_file, label: "National ID / Passport" },
      { input: form.other_files, label: "Additional Certificate" },
    ];

    fileMap.forEach(({ input, label }) => {
      if (input && input.files) {
        Array.from(input.files).forEach((f) => {
          uploadedDocs.push({ label, name: f.name });
        });
      }
    });

    const newDoctor = {
      id: `DOC-${Math.floor(1000 + Math.random() * 9000)}`,
      role: "doctor",
      firstName,
      lastName,
      specialty,
      licenseNumber,
      email,
      password,
      status: "pending",
    };

    saveUser(newDoctor);
    syncDoctorRequestToAdmin(newDoctor, uploadedDocs);

    form.reset();
    showFormMessage(
      form,
      "Registration received! Your account will be activated once an administrator verifies your documents.",
      "success",
    );
  }

  function handleForgotPassword(form) {
    const email = form.email.value.trim().toLowerCase();
    const existing = findUserByEmail(email);

    if (!existing) {
      showFormMessage(
        form,
        "If an account exists for this email, a password reset link has been sent.",
        "success",
      );
      return;
    }

    showFormMessage(
      form,
      `Password reset instructions have been sent to ${email}.`,
      "success",
    );
    form.reset();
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
        if (type === "login") handleLogin(form);
        else if (type === "signup") handlePatientSignup(form);
        else if (type === "doctor-signup") handleDoctorSignup(form);
        else if (type === "forgot") handleForgotPassword(form);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateSpecialties();
    updateBackToSignInLink();
    initForms();
  });
})();
