// Settings page: demo version. Data is saved in the browser (localStorage) only.
// When you have a backend, replace the save/load parts with requests to your API.

const PROFILE_KEY = "adminProfile";
const NOTIF_KEY = "adminNotifications";
const PASSWORD_KEY = "adminPassword";

// DEMO ONLY: the password before the admin ever changes it.
const DEMO_DEFAULT_PASSWORD = "admin1234";

const profileForm = document.getElementById("profile-form");
const passwordForm = document.getElementById("password-form");
const notificationsForm = document.getElementById("notifications-form");

function showMessage(id, text, ok) {
    const el = document.getElementById(id);
    el.textContent = text;
    el.className = "form-message " + (ok ? "success" : "error");
}

function load(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

// ----- Load saved values -----
const savedProfile = load(PROFILE_KEY);
if (savedProfile) {
    profileForm.elements["full-name"].value = savedProfile.name || "";
    profileForm.elements["email"].value = savedProfile.email || "";
    profileForm.elements["phone"].value = savedProfile.phone || "";
}

const savedNotifs = load(NOTIF_KEY);
if (savedNotifs) {
    notificationsForm.querySelectorAll('input[name="notify"]').forEach(box => {
        box.checked = savedNotifs.includes(box.value);
    });
}

// ----- Profile -----
profileForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = profileForm.elements["full-name"].value.trim();
    const email = profileForm.elements["email"].value.trim();
    const phone = profileForm.elements["phone"].value.replace(/\s/g, "");

    if (name.length < 2) {
        return showMessage("profile-message", "Please enter your full name.", false);
    }
    if (!profileForm.elements["email"].checkValidity() || email === "") {
        return showMessage("profile-message", "Please enter a valid email address.", false);
    }
    if (phone !== "" && !/^0\d{9}$/.test(phone)) {
        return showMessage("profile-message", "Phone must have 10 digits and start with 0.", false);
    }

    const ok = save(PROFILE_KEY, { name, email, phone });
    showMessage("profile-message", ok ? "Profile saved." : "Could not save your profile.", ok);
});

// ----- Password -----
// DEMO ONLY: the password is stored as a salted SHA-256 hash in localStorage.
// A real project must hash and check it on the server (bcrypt or argon2).
async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(salt + password);
    const buffer = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomSalt() {
    return [...crypto.getRandomValues(new Uint8Array(16))]
        .map(b => b.toString(16).padStart(2, "0")).join("");
}

passwordForm.addEventListener("submit", async event => {
    event.preventDefault();

    const current = passwordForm.elements["current-password"].value;
    const next = passwordForm.elements["new-password"].value;
    const confirm = passwordForm.elements["confirm-password"].value;

    if (!window.crypto || !crypto.subtle) {
        return showMessage("password-message", "Saving a password only works on localhost or https.", false);
    }
    if (current === "") {
        return showMessage("password-message", "Enter your current password.", false);
    }
    if (next.length < 8) {
        return showMessage("password-message", "The new password must have at least 8 characters.", false);
    }
    if (next === current) {
        return showMessage("password-message", "The new password must be different from the current one.", false);
    }
    if (next !== confirm) {
        return showMessage("password-message", "The two new passwords do not match.", false);
    }

    const stored = load(PASSWORD_KEY);
    const currentIsCorrect = stored
        ? (await hashPassword(current, stored.salt)) === stored.hash
        : current === DEMO_DEFAULT_PASSWORD;

    if (!currentIsCorrect) {
        return showMessage("password-message", "The current password is incorrect.", false);
    }

    const salt = randomSalt();
    const ok = save(PASSWORD_KEY, { salt, hash: await hashPassword(next, salt) });

    if (!ok) {
        return showMessage("password-message", "Could not save the new password.", false);
    }

    passwordForm.reset();
    hidePasswords();
    showMessage("password-message", "Password updated.", true);
});

// ----- Notifications -----
notificationsForm.addEventListener("submit", event => {
    event.preventDefault();

    const chosen = [...notificationsForm.querySelectorAll('input[name="notify"]:checked')]
        .map(box => box.value);

    const ok = save(NOTIF_KEY, chosen);
    showMessage("notifications-message", ok ? "Preferences saved." : "Could not save your preferences.", ok);
});

// ----- Show / hide password -----
document.querySelectorAll(".toggle-password").forEach(button => {
    const input = button.previousElementSibling;

    button.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.textContent = show ? "Hide" : "Show";
        button.setAttribute("aria-label", show ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(show));
    });
});

function hidePasswords() {
    document.querySelectorAll('.toggle-password[aria-pressed="true"]').forEach(button => button.click());
}

