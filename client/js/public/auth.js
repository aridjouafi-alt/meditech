/* auth.js: JavaScript form validation + sign in / sign up / forgot password + redirects.
   Needs data.js loaded first.

   HOW VALIDATION WORKS
   - The HTML attributes (required, type="email", minlength, pattern) describe the rules.
   - This script reads those rules with the browser's Constraint Validation API
     (input.validity), adds the rules HTML can't express (passwords match, file type/size),
     and shows a clear message under each field.

   FRONT-END DEMO ONLY
   Accounts are kept in the browser (localStorage) so the whole flow can be tested before
   the backend exists. Real passwords must never be stored like this: when the backend is
   ready, replace the handlers at the bottom with a fetch() to the server. */
(() => {
  "use strict";

  /* data-base="" on index.html, data-base="../../" on pages/public/*.html */
  const BASE = document.body.dataset.base || "";
  const USERS_KEY = "tabibi_users";
  const SESSION_KEY = "tabibi_session";
  const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];

  /* ---------------------------------------------------------------
     Storage helpers (never crash if the browser blocks storage)
     --------------------------------------------------------------- */
  function read(kind, key, fallback) {
    try {
      const raw = window[kind + "Storage"].getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function write(kind, key, value) {
    try {
      window[kind + "Storage"].setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  const storedUsers = () => read("local", USERS_KEY, []);
  const allUsers = () => DEMO_USERS.concat(storedUsers());
  const findUser = (email, role) => allUsers().find((u) => u.email === email && u.role === role);

  function saveUser(user) {
    const list = storedUsers();
    list.push(user);
    write("local", USERS_KEY, list);
  }

  function startSession(user) {
    write("session", SESSION_KEY, {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role
    });
  }

  /* For your teammates' dashboards:
       Tabibi.getUser()  -> { firstName, lastName, email, role } or null
       Tabibi.logout()   -> clears the session and goes back to the landing page */
  window.Tabibi = {
    getUser: () => read("session", SESSION_KEY, null),
    logout(redirectTo) {
      try { window.sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* ignore */ }
      window.location.href = redirectTo || BASE + "index.html";
    }
  };

  /* ---------------------------------------------------------------
     Validation
     --------------------------------------------------------------- */
  function labelOf(input) {
    return input.labels && input.labels[0] ? input.labels[0].textContent.trim() : "This field";
  }

  /* Messages for the rules written as HTML attributes */
  function attributeMessage(input) {
    const validity = input.validity;
    const label = labelOf(input);

    if (validity.valueMissing) {
      if (input.type === "file") return "Please choose a file.";
      if (input.tagName === "SELECT") return "Please choose a " + label.toLowerCase() + ".";
      return label + " is required.";
    }
    if (validity.typeMismatch) return "Enter a valid email address.";
    if (input.minLength > 0 && input.value.length > 0 && input.value.length < input.minLength) {
      return label + " must be at least " + input.minLength + " characters.";
    }
    if (validity.patternMismatch) return input.dataset.patternMessage || "Please use the requested format.";
    return "";
  }

  /* Rules HTML can't express */
  function customMessage(input) {
    if (input.dataset.match) {
      const other = input.form.elements[input.dataset.match];
      if (other && input.value !== other.value) return "Passwords do not match.";
    }
    if (input.type === "file" && input.files.length > 0) {
      const limit = MAX_FILE_MB * 1024 * 1024;
      for (const file of input.files) {
        if (!ALLOWED_FILE_TYPES.includes(file.type)) return file.name + ": only PDF, JPG or PNG files are allowed.";
        if (file.size > limit) return file.name + " is larger than " + MAX_FILE_MB + " MB.";
      }
    }
    return "";
  }

  function showError(input, message) {
    const id = input.id + "-error";
    let box = document.getElementById(id);
    if (!box) {
      box = document.createElement("p");
      box.id = id;
      box.className = "field-error";
      box.setAttribute("aria-live", "polite");
      input.insertAdjacentElement("afterend", box);
    }
    box.textContent = message;
    box.hidden = !message;
    input.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    input.setAttribute("aria-describedby", id);
  }

  function validateField(input) {
    const message = attributeMessage(input) || customMessage(input);
    showError(input, message);
    return message === "";
  }

  function clearErrors(form) {
    form.querySelectorAll(".field-error").forEach((box) => { box.hidden = true; });
    form.querySelectorAll(".is-invalid").forEach((field) => {
      field.classList.remove("is-invalid");
      field.setAttribute("aria-invalid", "false");
    });
  }

  function setFormMessage(form, text, type) {
    let box = form.querySelector(".form-message");
    if (!box) {
      box = document.createElement("p");
      box.className = "form-message";
      box.setAttribute("role", "alert");
      form.prepend(box);
    }
    box.textContent = text;
    box.classList.toggle("form-error", type === "error");
    box.classList.toggle("form-success", type === "success");
    box.hidden = false;
    if (box.scrollIntoView) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function clearFormMessage(form) {
    const box = form.querySelector(".form-message");
    if (box) box.hidden = true;
  }

  function attachValidation(form) {
    /* The script shows the messages, so turn off the browser's own pop-ups.
       The HTML attributes stay in place and are still the source of the rules. */
    form.noValidate = true;

    const fields = Array.from(form.elements).filter(
      (el) => el.matches("input, select, textarea") && el.id
    );

    fields.forEach((field) => {
      field.addEventListener("blur", () => validateField(field));
      field.addEventListener("change", () => validateField(field));
      field.addEventListener("input", () => {
        if (field.classList.contains("is-invalid")) validateField(field);
        /* typing in "password" re-checks "confirm password" */
        const dependent = form.querySelector('[data-match="' + field.name + '"]');
        if (dependent && dependent.value) validateField(dependent);
      });
    });

    return {
      validateAll() {
        let firstInvalid = null;
        fields.forEach((field) => {
          if (!validateField(field) && !firstInvalid) firstInvalid = field;
        });
        if (firstInvalid) firstInvalid.focus();
        return firstInvalid === null;
      }
    };
  }

  /* ---------------------------------------------------------------
     Form handlers (called only when every field is valid)
     --------------------------------------------------------------- */
  /* Shows a success message, then opens the dashboard after a short pause */
  function goToDashboard(form, message, role) {
    const url = BASE + ROUTES[role];
    setFormMessage(form, message, "success");
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    console.info("Tabibi: opening " + url); /* press F12 > Console to see the path used */
    window.setTimeout(() => { window.location.href = url; }, 700);
  }

  function handleLogin(form) {
    const role = form.dataset.role;
    const email = form.elements.email.value.trim().toLowerCase();
    const password = form.elements.password.value;
    const account = allUsers().find((u) => u.email === email);

    if (!account) {
      setFormMessage(form, "No account was found with this email. Check the address or create an account.", "error");
      return;
    }
    if (account.role !== role) {
      const other = account.role === "doctor" ? "a doctor" : "a patient";
      const where = account.role === "doctor" ? "the doctor sign in" : "the patient sign in";
      setFormMessage(form, "This email belongs to " + other + " account. Please use " + where + ".", "error");
      return;
    }
    if (account.password !== password) {
      setFormMessage(form, "Incorrect password. Try again, or use “Forgot password?”.", "error");
      return;
    }
    if (account.status === "pending") {
      setFormMessage(form, "Your documents are still being verified. We’ll email you once your account is approved.", "error");
      return;
    }
    startSession(account);
    goToDashboard(form, "Signed in successfully. Taking you to your dashboard…", role);
  }

  function handlePatientSignup(form) {
    const f = form.elements;
    const email = f.email.value.trim().toLowerCase();

    if (allUsers().some((u) => u.email === email)) {
      showError(f.email, "An account with this email already exists.");
      f.email.focus();
      return;
    }
    const user = {
      role: "patient",
      firstName: f.first_name.value.trim(),
      lastName: f.last_name.value.trim(),
      email: email,
      password: f.password.value,
      status: "active"
    };
    saveUser(user);
    startSession(user);
    goToDashboard(form, "Account created. Taking you to your dashboard…", "patient");
  }

  function handleDoctorSignup(form) {
    const f = form.elements;
    const email = f.email.value.trim().toLowerCase();

    if (allUsers().some((u) => u.email === email)) {
      showError(f.email, "An account with this email already exists.");
      f.email.focus();
      return;
    }
    saveUser({
      role: "doctor",
      firstName: f.first_name.value.trim(),
      lastName: f.last_name.value.trim(),
      email: email,
      password: f.password.value,
      specialty: f.specialty.value,
      license: f.license_number.value.trim(),
      status: "pending" /* becomes "active" after an admin checks the documents */
    });
    form.reset();
    clearErrors(form);
    setFormMessage(form, "Thank you! Your registration was sent. We’ll email you once your documents are verified.", "success");
    form.querySelector('button[type="submit"]').disabled = true;
  }

  function handleForgot(form) {
    const email = form.elements.email.value.trim();
    form.reset();
    clearErrors(form);
    setFormMessage(form, "If an account exists for " + email + ", we’ve sent instructions to reset the password.", "success");
  }

  const HANDLERS = {
    login: handleLogin,
    signup: handlePatientSignup,
    "doctor-signup": handleDoctorSignup,
    forgot: handleForgot
  };

  /* ---------------------------------------------------------------
     Page setup
     --------------------------------------------------------------- */
  function fillSpecialties() {
    const select = document.getElementById("specialty");
    if (!select) return;
    if (typeof SPECIALTIES === "undefined") {
      const option = document.createElement("option");
      option.disabled = true;
      option.textContent = "Specialties could not be loaded (check js/data.js)";
      select.append(option);
      return;
    }
    SPECIALTIES.forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.append(option);
    });
  }

  /* forgot-password.html?role=doctor sends the person back to the doctor sign-in */
  function setupBackLink() {
    const link = document.getElementById("back-to-signin");
    if (!link) return;
    const role = new URLSearchParams(window.location.search).get("role");
    link.href = role === "doctor" ? "doctor-login.html" : BASE + ROUTES.patientLogin;
  }

  fillSpecialties();
  setupBackLink();

  /* If data.js is missing, say so on the form instead of failing silently */
  if (typeof DEMO_USERS === "undefined" || typeof ROUTES === "undefined") {
    const text = "The page could not load js/data.js. Check that the file is in the js folder and that the <script> path is correct.";
    console.error("Tabibi: " + text);
    document.querySelectorAll("form[data-form]").forEach((form) => setFormMessage(form, text, "error"));
    return;
  }

  document.querySelectorAll("form[data-form]").forEach((form) => {
    const handler = HANDLERS[form.dataset.form];
    if (!handler) return;

    const validator = attachValidation(form);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearFormMessage(form);
      if (validator.validateAll()) handler(form);
    });
  });
})();