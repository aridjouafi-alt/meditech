(() => {
  "use strict";

  function onReady(cb) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", cb);
    } else {
      cb();
    }
  }

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function statusMeta(status) {
    const s = String(status || "pending").toLowerCase();
    if (s === "approved" || s === "confirmed") {
      return { label: "Confirmed", cls: "status-confirmed" };
    }
    if (s === "rejected") {
      return { label: "Rejected", cls: "status-rejected" };
    }
    return { label: "Waiting", cls: "status-waiting" };
  }

  function mapNotifType(category) {
    if (category === "doctor-requests") return { type: "request", tag: "New request" };
    if (category === "users") return { type: "rating", tag: "Users" };
    return { type: "email", tag: "System" };
  }

  onReady(() => {
    const adminStore = window.TABIBI_ADMIN;
    if (!adminStore || !adminStore.state) return;

    initSharedHeader();
    initDashboardPage();
    initDoctorRequestsPage();
    initDoctorProfilePage();
    initNotificationsPage();
    initSettingsPage();
  });

  /* ---------- Shared Header & Logout Link ---------- */
  function initSharedHeader() {
    const { state } = window.TABIBI_ADMIN;
    document.querySelectorAll(".user-name").forEach((el) => {
      el.textContent = state.admin.name || "Admin";
    });
    // Redirect broken ../public/login.html links to index.html#sign_in
    document.querySelectorAll('a[href="../public/login.html"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        window.location.href = "../../index.html#sign_in";
      });
    });
  }

  /* ---------- 1. Admin Dashboard (pages/admin/dashboard.html) ---------- */
  function initDashboardPage() {
    const statsEl = document.getElementById("stats");
    const doctorsListEl = document.getElementById("doctors-list");
    const alertsListEl = document.getElementById("alerts-list");
    if (!statsEl && !doctorsListEl && !alertsListEl) return;

    const { state } = window.TABIBI_ADMIN;
    const reqs = state.doctorRequests || [];
    const pendingCount = reqs.filter((r) => r.status === "pending").length;

    if (statsEl) {
      const s = state.dashboardStats;
      statsEl.innerHTML = `
        <article class="card1">
          <p class="card1-label">Total patients</p>
          <p class="card1-number">${esc(s.totalPatients)}</p>
          <p class="card1-note">${esc(s.totalPatientsNote)}</p>
        </article>
        <article class="card1">
          <p class="card1-label">Active doctors</p>
          <p class="card1-number">${esc(s.totalDoctors)}</p>
          <p class="card1-note">${esc(s.totalDoctorsNote)}</p>
        </article>
        <article class="card1">
          <p class="card1-label">Pending requests</p>
          <p class="card1-number">${pendingCount}</p>
          <p class="card1-note">${esc(s.pendingNote)}</p>
        </article>
        <article class="card1">
          <p class="card1-label">Total appointments</p>
          <p class="card1-number">${esc(s.totalAppointments)}</p>
          <p class="card1-note">${esc(s.appointmentsNote)}</p>
        </article>
      `;
    }

    if (doctorsListEl) {
      doctorsListEl.innerHTML = reqs
        .slice(0, 5)
        .map((doc) => {
          const st = statusMeta(doc.status);
          return `
            <li class="Doctors">
              <a href="doctor-profile.html?id=${encodeURIComponent(doc.id)}" class="doctor-link">
                <div>
                  <p class="name">${esc(doc.name)}</p>
                  <p class="spec">${esc(doc.specialty)} · ${esc(doc.wilaya)}</p>
                </div>
                <span class="status ${st.cls}">${st.label}</span>
              </a>
            </li>
          `;
        })
        .join("");
    }

    if (alertsListEl) {
      const notifs = state.notifications || [];
      alertsListEl.innerHTML = notifs
        .slice(0, 5)
        .map((n) => {
          const href = n.link || "notifications.html";
          return `
            <li class="alert clickable" data-href="${esc(href)}">
              <div class="alert-body">
                <p><a href="${esc(href)}">${esc(n.title)}</a></p>
                <span class="alert-detail">${esc(n.message)}</span>
                <span class="alert-time">${esc(n.time)}</span>
              </div>
            </li>
          `;
        })
        .join("");

      alertsListEl.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        const li = e.target.closest(".alert[data-href]");
        if (li) window.location.href = li.dataset.href;
      });
    }
  }

  /* ---------- 2. Doctor Requests (pages/admin/doctor-requests.html) ---------- */
  function initDoctorRequestsPage() {
    const listEl = document.getElementById("requests-list");
    if (!listEl) return;

    const store = window.TABIBI_ADMIN;
    const msgEl = document.getElementById("request-message");

    function updateCounts() {
      const reqs = store.state.doctorRequests || [];
      const total = reqs.length;
      const waiting = reqs.filter((r) => r.status === "pending").length;
      const confirmed = reqs.filter((r) => r.status === "approved").length;
      const rejected = reqs.filter((r) => r.status === "rejected").length;

      const setTxt = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      setTxt("count-total", total);
      setTxt("count-waiting", waiting);
      setTxt("count-confirmed", confirmed);
      setTxt("count-rejected", rejected);
    }

    function render() {
      updateCounts();
      const reqs = store.state.doctorRequests || [];
      listEl.innerHTML = reqs
        .map((doc) => {
          const st = statusMeta(doc.status);
          const isPending = doc.status === "pending";
          return `
            <li class="Doctors doctor-row clickable" data-id="${esc(doc.id)}">
              <div>
                <p class="name"><a href="doctor-profile.html?id=${encodeURIComponent(doc.id)}">${esc(doc.name)}</a></p>
                <p class="spec">${esc(doc.specialty)} · ${esc(doc.wilaya)} · Submitted ${esc(doc.submittedOn)}</p>
              </div>
              <span class="status ${st.cls}">${st.label}</span>
              <div class="request-actions">
                ${
                  isPending
                    ? `<button type="button" class="btn btn-accept" data-action="approved">Accept</button>
                       <button type="button" class="btn btn-reject" data-action="rejected">Reject</button>`
                    : `<a href="doctor-profile.html?id=${encodeURIComponent(doc.id)}" class="btn-link">View file</a>`
                }
              </div>
            </li>
          `;
        })
        .join("");
    }

    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      const row = e.target.closest(".doctor-row");
      if (!row) return;
      const id = row.dataset.id;

      if (btn) {
        const action = btn.dataset.action;
        const doc = store.getDoctorRequestById(id);
        if (!doc) return;

        store.setDoctorRequestStatus(id, action, {
          reason: action === "rejected" ? "incomplete-docs" : "",
          note: action === "approved" ? "Verified by administrator." : "Declined during review.",
        });

        if (action === "approved") {
          store.state.dashboardStats.totalDoctors += 1;
          store.save();
        }

        if (typeof TABIBI_SYNC !== "undefined") {
          TABIBI_SYNC.onAdminDoctorDecision(doc, action);
        }

        if (msgEl) {
          msgEl.textContent = `${doc.name} has been ${action === "approved" ? "confirmed" : "rejected"}.`;
          msgEl.className = `form-message ${action === "approved" ? "success" : "error"}`;
        }
        render();
        return;
      }

      if (!e.target.closest("a")) {
        window.location.href = `doctor-profile.html?id=${encodeURIComponent(id)}`;
      }
    });

    render();
  }

  /* ---------- 3. Doctor Profile Review (pages/admin/doctor-profile.html) ---------- */
  function initDoctorProfilePage() {
    const profileSec = document.getElementById("profile");
    const notFoundEl = document.getElementById("not-found");
    if (!profileSec || !notFoundEl) return;

    const store = window.TABIBI_ADMIN;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || (store.state.doctorRequests[0] && store.state.doctorRequests[0].id);
    const doc = store.getDoctorRequestById(id);

    if (!doc) {
      profileSec.hidden = true;
      notFoundEl.hidden = false;
      return;
    }

    const initials = doc.name
      .replace(/^Dr\.?\s*/i, "")
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || "")
      .join("")
      .toUpperCase();

    const setText = (elId, val) => {
      const el = document.getElementById(elId);
      if (el) el.textContent = val || "—";
    };

    setText("avatar", initials || "DR");
    setText("doc-name", `${doc.name}${doc.credentials ? ` (${doc.credentials})` : ""}`);
    setText("doc-spec", `${doc.specialty} · ${doc.wilaya}`);
    setText("doc-about", doc.bio);
    setText("doc-email", doc.email);
    setText("doc-phone", doc.phone);
    setText("doc-wilaya", doc.wilaya);
    setText("doc-license", doc.licenseNumber);
    setText("doc-experience", doc.experience ? `${doc.experience} years` : "—");
    setText("doc-date", doc.submittedOn);

    const statusBadge = document.getElementById("doc-status");
    const actionsBox = document.getElementById("doc-actions");
    const msgEl = document.getElementById("decision-message");

    function refreshStatus() {
      const st = statusMeta(doc.status);
      if (statusBadge) {
        statusBadge.textContent = st.label;
        statusBadge.className = `status ${st.cls}`;
      }
      if (actionsBox) {
        actionsBox.hidden = doc.status !== "pending";
      }
    }

    function decide(newStatus) {
      store.setDoctorRequestStatus(doc.id, newStatus, {
        reason: newStatus === "rejected" ? "incomplete-docs" : "",
        note: newStatus === "approved" ? "Verified by administrator." : "Declined during review.",
      });
      if (newStatus === "approved") {
        store.state.dashboardStats.totalDoctors += 1;
        store.save();
      }
      if (typeof TABIBI_SYNC !== "undefined") {
        TABIBI_SYNC.onAdminDoctorDecision(doc, newStatus);
      }
      if (msgEl) {
        msgEl.textContent =
          newStatus === "approved"
            ? `${doc.name} has been approved and listed in the directory.`
            : `${doc.name}'s request has been rejected.`;
        msgEl.className = `form-message ${newStatus === "approved" ? "success" : "error"}`;
      }
      refreshStatus();
    }

    const acceptBtn = document.getElementById("accept-btn");
    const rejectBtn = document.getElementById("reject-btn");
    if (acceptBtn) acceptBtn.addEventListener("click", () => decide("approved"));
    if (rejectBtn) rejectBtn.addEventListener("click", () => decide("rejected"));

    refreshStatus();
  }

  /* ---------- 4. Admin Notifications (pages/admin/notifications.html) ---------- */
  function initNotificationsPage() {
    const listEl = document.getElementById("notif-list");
    if (!listEl) return;

    const store = window.TABIBI_ADMIN;
    const emptyEl = document.getElementById("notif-empty");
    const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
    let activeFilter = "all";

    function render() {
      const items = (store.state.notifications || []).map((n) => ({
        ...n,
        ...mapNotifType(n.category),
      }));

      const setTxt = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      setTxt("count-all", items.length);
      setTxt("count-request", items.filter((i) => i.type === "request").length);
      setTxt("count-rating", items.filter((i) => i.type === "rating").length);
      setTxt("count-email", items.filter((i) => i.type === "email").length);

      const visible =
        activeFilter === "all" ? items : items.filter((i) => i.type === activeFilter);

      listEl.innerHTML = visible
        .map(
          (item) => `
          <li class="alert alert-${item.type}${item.link ? " clickable" : ""}" data-id="${esc(item.id)}" data-href="${esc(item.link || "")}">
            <div class="alert-body">
              <p>${item.link ? `<a href="${esc(item.link)}">${esc(item.title)}</a>` : esc(item.title)}</p>
              <span class="alert-detail">${esc(item.message)}</span>
              <span class="alert-time">${esc(item.time)}</span>
            </div>
            <span class="type-tag">${esc(item.tag)}</span>
          </li>
        `
        )
        .join("");

      if (emptyEl) emptyEl.hidden = visible.length > 0;
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter || "all";
        filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        render();
      });
    });

    listEl.addEventListener("click", (e) => {
      const li = e.target.closest(".alert[data-id]");
      if (!li) return;
      store.markNotificationRead(li.dataset.id);
      if (!e.target.closest("a") && li.dataset.href) {
        window.location.href = li.dataset.href;
      }
    });

    render();
  }

  /* ---------- 5. Admin Settings (pages/admin/settings.html) ---------- */
  function initSettingsPage() {
    const profileForm = document.getElementById("profile-form");
    const passwordForm = document.getElementById("password-form");
    const notifForm = document.getElementById("notifications-form");
    if (!profileForm && !passwordForm && !notifForm) return;

    const store = window.TABIBI_ADMIN;

if (profileForm) {
      const nameInput = document.getElementById("full-name");
      const emailInput = document.getElementById("email");
      const phoneInput = document.getElementById("phone");
      const msgEl = document.getElementById("profile-message");

      if (nameInput) nameInput.value = store.state.admin.name || "";
      if (emailInput) emailInput.value = store.state.admin.email || "";
      if (phoneInput) phoneInput.value = store.state.admin.phone || "";

      profileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput ? phoneInput.value.trim() : "";

        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        const nameOk = /^[\p{L}\s'-]{2,60}$/u.test(name);
        const cleanPhone = phone.replace(/[\s.-]/g, "");
        const phoneOk = !phone || /^(?:\+213|0)[1-9]\d{8}$/.test(cleanPhone);

        if (!nameOk) {
          msgEl.textContent = "Please enter a valid full name (letters only, at least 2 characters).";
          msgEl.className = "form-message error";
          nameInput.focus();
          return;
        }
        if (!emailOk) {
          msgEl.textContent = "Please enter a valid email address (e.g. admin@tabibi.dz).";
          msgEl.className = "form-message error";
          emailInput.focus();
          return;
        }
        if (!phoneOk) {
          msgEl.textContent = "Please enter a valid Algerian phone number (e.g. 0550 12 34 56 or +213550123456).";
          msgEl.className = "form-message error";
          phoneInput.focus();
          return;
        }

        store.state.admin.name = name;
        store.state.admin.email = email;
        store.state.admin.phone = phone;
        store.save();
        initSharedHeader();

        msgEl.textContent = "Profile settings saved.";
        msgEl.className = "form-message success";
      });
    }

    if (passwordForm) {
      passwordForm.querySelectorAll(".toggle-password").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = btn.previousElementSibling;
          if (!input) return;
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          btn.textContent = show ? "Hide" : "Show";
          btn.setAttribute("aria-pressed", String(show));
        });
      });

      passwordForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const cur = document.getElementById("current-password").value;
        const next = document.getElementById("new-password").value;
        const conf = document.getElementById("confirm-password").value;
        const msgEl = document.getElementById("password-message");

        if (cur !== store.state.admin.password) {
          msgEl.textContent = "Current password is incorrect.";
          msgEl.className = "form-message error";
          return;
        }
        if (next.length < 8) {
          msgEl.textContent = "New password must be at least 8 characters.";
          msgEl.className = "form-message error";
          return;
        }
        if (next !== conf) {
          msgEl.textContent = "New password and confirmation do not match.";
          msgEl.className = "form-message error";
          return;
        }

        store.state.admin.password = next;
        store.save();
        passwordForm.reset();
        msgEl.textContent = "Password updated successfully.";
        msgEl.className = "form-message success";
      });
    }

    if (notifForm) {
      const msgEl = document.getElementById("notifications-message");
      notifForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const checked = Array.from(
          notifForm.querySelectorAll('input[name="notify"]:checked')
        ).map((cb) => cb.value);

        store.state.settings.notifications.emailOnNewDoctorRequest = checked.includes("doctors");
        store.state.settings.notifications.systemAlerts = checked.includes("stock");
        store.state.settings.notifications.dailySummary = checked.includes("appointments");
        store.save();

        msgEl.textContent = "Notification preferences saved.";
        msgEl.className = "form-message success";
      });
    }
  }
})();