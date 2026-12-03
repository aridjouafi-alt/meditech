(() => {
  "use strict";

  function onReady(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  const store = window.TABIBI_DATA || {
    state: {},
    save() {},
    reset() {},
  };

  let pushNotification = () => {};

  /* ---------------------------------------------------------------------
   * Session: the logout page ends it; every other doctor page requires a
   * signed-in doctor (pending/rejected doctors only reach the waiting page).
   * ------------------------------------------------------------------- */
  const PAGE = (window.location.pathname.split("/").pop() || "").toLowerCase();
  const IS_LOGOUT_PAGE = PAGE === "doctor-logout.html";
  const IS_WAITING_PAGE = PAGE === "doctor-waiting.html";
  const HAS_AUTH = typeof TABIBI_AUTH !== "undefined";

  if (IS_LOGOUT_PAGE && HAS_AUTH) {
    TABIBI_AUTH.logout();
    return;
  }
  const SESSION = HAS_AUTH
    ? TABIBI_AUTH.requireRole("doctor", { allowUnapproved: IS_WAITING_PAGE })
    : null;
  if (HAS_AUTH && !SESSION) return;
  const DOCTOR_UID = store.userId || (SESSION && SESSION.id) || null;

  onReady(() => {
    // Shared UI & Dynamic Data Hydration (runs on all pages)
    hydrateFromShared();
    syncDynamicDates();
    initSharedDoctorProfile();
    initSharedFooter();
    initSidebarToggle();
    initNotificationBell();

    // Page-specific modules (each checks for its own containers before running)
    initDashboardPage();
    initAppointmentsPage();
    initCalendarPage();
    initPrescriptionsPage();
    initAnnouncementsPage();
    initChatPage();
    initFeedbackPage();
    initProfilePage();
    initPasswordChange();
    initWaitingPage();
  });

  /* =========================================================================
   * 0. SHARED: Dynamic Doctor Profile & Footer
   * ========================================================================= */
  function initSharedDoctorProfile() {
    const doc = store.state.doctor;
    if (!doc) return;

    const picEl = document.getElementById("doctor_picture");
    const nameEl = document.getElementById("doctor-name");
    const specEl = document.getElementById("doctor-specialty");

    if (picEl) {
      picEl.src = doc.photo;
      picEl.alt = doc.name;
    }
    if (nameEl) nameEl.textContent = doc.name;
    if (specEl) specEl.textContent = doc.specialty;
  }

  function initSharedFooter() {
    const footerData = store.state.footer;
    const footerEl = document.querySelector(".page-footer");
    if (!footerData || !footerEl) return;

    footerEl.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = footerData.copyright;
    footerEl.appendChild(p);
  }

  /* =========================================================================
   * 1. SHARED: App Sidebar Drawer (JS-driven)
   * ========================================================================= */
  function initSidebarToggle() {
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.querySelector(".app-sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const closeBtn = document.getElementById("sidebarCloseBtn");

    if (!menuToggle || !sidebar || !backdrop) return;

    const setMenuState = (isOpen) => {
      sidebar.classList.toggle("open", isOpen);
      backdrop.classList.toggle("active", isOpen);
      document.body.classList.toggle("no-scroll", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      sidebar.setAttribute("aria-hidden", String(!isOpen));

      if (!isOpen && document.activeElement && sidebar.contains(document.activeElement)) {
        menuToggle.focus();
      }
    };

    menuToggle.addEventListener("click", () => {
      setMenuState(!sidebar.classList.contains("open"));
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", () => setMenuState(false));
    }

    backdrop.addEventListener("click", () => setMenuState(false));

    sidebar.addEventListener("click", (event) => {
      if (event.target.closest(".sidebar-link")) {
        setMenuState(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("open")) {
        setMenuState(false);
      }
    });
  }

  /* =========================================================================
   * 2. SHARED: Dynamic Notification Bell Dropdown
   * ========================================================================= */
  function initNotificationBell() {
    const bellBtn = document.querySelector(".bell");
    if (!bellBtn) return;

    const notifPanel = document.getElementById("notif-panel");
    const badge = bellBtn.querySelector(".badge");
    const notifList = document.getElementById("notifList");
    const markAllBtn = document.getElementById("notifMarkAll");

    if (!Array.isArray(store.state.notifications)) {
      store.state.notifications = [];
    }

    const renderNotifications = () => {
      const items = store.state.notifications;
      const unreadCount = items.filter((n) => n.unread).length;

      if (badge) {
        badge.textContent = String(unreadCount);
        badge.hidden = unreadCount === 0;
      }
      bellBtn.setAttribute("aria-label", `Notifications, ${unreadCount} unread`);

      if (!notifList) return;
      notifList.innerHTML = "";

      if (items.length === 0) {
        const li = document.createElement("li");
        li.className = "notif-item";
        li.innerHTML = `<a href="#"><span class="patient-diagnosis">No notifications right now.</span></a>`;
        notifList.appendChild(li);
        return;
      }

      items.forEach((item) => {
        const li = document.createElement("li");
        li.className = item.unread ? "notif-item unread" : "notif-item";
        li.dataset.notifId = item.id;

        const link = document.createElement("a");
        link.href = item.href || "#";

        const strong = document.createElement("strong");
        strong.textContent = item.title;

        const timeSpan = document.createElement("span");
        timeSpan.className = "notif-time";
        timeSpan.textContent = item.time;

        link.append(strong, document.createTextNode(` ${item.text}`), timeSpan);
        li.appendChild(link);
        notifList.appendChild(li);
      });
    };

    renderNotifications();
    document.addEventListener("tabibi:notifications-changed", renderNotifications);

    pushNotification = (titleText, bodyText, href = "#") => {
      store.state.notifications.unshift({
        id: `notif-${Date.now()}`,
        title: titleText,
        text: bodyText,
        href,
        time: "Just now",
        unread: true,
      });
      store.save();
      renderNotifications();
    };

    if (!notifPanel) return;

    const setPanelOpen = (open) => {
      notifPanel.hidden = !open;
      bellBtn.setAttribute("aria-expanded", String(open));
    };

    bellBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      setPanelOpen(notifPanel.hidden);
    });

    if (markAllBtn) {
      markAllBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        store.state.notifications.forEach((n) => {
          n.unread = false;
        });
        store.save();
        renderNotifications();
      });
    }

    if (notifList) {
      notifList.addEventListener("click", (event) => {
        const li = event.target.closest(".notif-item");
        if (!li) return;
        const found = store.state.notifications.find((n) => n.id === li.dataset.notifId);
        if (found) {
          found.unread = false;
          store.save();
          renderNotifications();
        }
        const link = li.querySelector("a");
        if (link && link.getAttribute("href") === "#") {
          event.preventDefault();
          setPanelOpen(false);
        }
      });
    }

    document.addEventListener("click", (event) => {
      if (
        !notifPanel.hidden &&
        !notifPanel.contains(event.target) &&
        !bellBtn.contains(event.target)
      ) {
        setPanelOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !notifPanel.hidden) {
        setPanelOpen(false);
      }
    });
  }

  /* =========================================================================
   * 3. PAGE: Doctor Dashboard (doctor-dashboard.html)
   * ========================================================================= */
  function initDashboardPage() {
    const statsSection = document.getElementById("dashboard-stats");
    if (!statsSection) return;

    const renderStats = () => {
      const s = store.state.dashboardStats;
      const pendingCount = (store.state.appointmentRequests || []).length;
      if (!s) return;

      statsSection.innerHTML = `
        <article class="stat-card">
          <img src="${s.todayIcon}" alt="" />
          <div>
            <h2>Today's Appointments</h2>
            <p class="stat-number">${s.todayAppointments}</p>
            <p class="stat-note">${s.todayNote}</p>
          </div>
        </article>
        <article class="stat-card">
          <img src="${s.pendingIcon}" alt="" />
          <div>
            <h2>Pending Requests</h2>
            <p class="stat-number">${pendingCount}</p>
            <p class="stat-note">${s.pendingNote}</p>
          </div>
        </article>
        <article class="stat-card">
          <img src="${s.totalIcon}" alt="" />
          <div>
            <h2>Total Patients</h2>
            <p class="stat-number">${s.totalPatients}</p>
            <p class="stat-note">${s.totalNote}</p>
          </div>
        </article>
      `;
    };

    const renderNextPatient = () => {
      const container = document.getElementById("next-patient-card");
      const np = store.state.nextPatient;
      if (!container) return;
      if (!np) {
        container.innerHTML = `
          <h3>Next Patient</h3>
          <p class="patient-diagnosis">No upcoming confirmed appointments.</p>
        `;
        return;
      }

      container.innerHTML = `
        <h3>Next Patient</h3>
        <div class="next-patient-header">
          <img src="${escapeHtml(np.photo)}" alt="${escapeHtml(np.name)}" class="patient-photo" />
          <div>
            <p class="patient-name" data-i18n-skip>${escapeHtml(np.name)}</p>
            <p class="patient-diagnosis" data-i18n-skip>${escapeHtml(np.diagnosis)}</p>
          </div>
          <a href="doctor-chat.html" class="btn">Chat</a>
        </div>
        <dl class="patient-info">
          <dt>Time</dt>
          <dd>${escapeHtml(np.time)}</dd>
          <dt>Age / Gender</dt>
          <dd>${escapeHtml(np.ageGender)}</dd>
          <dt>Visit Type</dt>
          <dd>${escapeHtml(np.visitType)}</dd>
        </dl>
        <div class="patient-actions">
          <a href="doctor-prescriptions.html" class="btn">Prescribe</a>
          <a href="doctor-calendar.html" class="btn">Reschedule</a>
        </div>
      `;
    };

    const renderDashboardRequests = () => {
      const list = document.getElementById("dashboard-requests-list");
      if (!list) return;
      const requests = store.state.appointmentRequests || [];
      list.innerHTML = "";

      if (requests.length === 0) {
        list.innerHTML = `<li class="empty-state"><p class="patient-diagnosis">No pending appointment requests.</p></li>`;
        return;
      }

      requests.slice(0, 2).forEach((req) => {
        const li = document.createElement("li");
        li.className = "request";
        li.dataset.reqId = req.id;
        li.innerHTML = `
          <img src="${escapeHtml(req.photo)}" alt="" class="patient-photo" />
          <div class="request-info">
            <p class="patient-name" data-i18n-skip>${escapeHtml(req.patientName)}</p>
            <p class="patient-diagnosis" data-i18n-skip>${escapeHtml(req.reason)} · ${escapeHtml(req.dateTime)}</p>
          </div>
          <div class="request-actions">
            <button type="button" class="btn-accept" aria-label="Accept ${escapeHtml(req.patientName)}">Accept</button>
            <button type="button" class="btn-refuse" aria-label="Refuse ${escapeHtml(req.patientName)}">Refuse</button>
          </div>
        `;
        list.appendChild(li);
      });
    };

    const reqListEl = document.getElementById("dashboard-requests-list");
    if (reqListEl) {
      reqListEl.addEventListener("click", (event) => {
        const acceptBtn = event.target.closest(".btn-accept");
        const refuseBtn = event.target.closest(".btn-refuse");
        if (!acceptBtn && !refuseBtn) return;

        const li = event.target.closest("li.request");
        if (!li) return;
        const reqId = li.dataset.reqId;
        const idx = store.state.appointmentRequests.findIndex((r) => r.id === reqId);
        if (idx === -1) return;

        const [req] = store.state.appointmentRequests.splice(idx, 1);
        if (req.sharedAppointmentId) {
          // Real booking: update the shared appointment and tell the patient.
          sharedAppointmentAction(req.sharedAppointmentId, acceptBtn ? "confirmed" : "declined");
          if (acceptBtn) {
            pushNotification("Appointment confirmed:", `${req.patientName} (${req.dateTime})`, "doctor-appointments.html");
          }
        } else if (acceptBtn) {
          store.state.upcomingAppointments.push({
            id: `app-${Date.now()}`,
            patientName: req.patientName,
            photo: req.photo,
            reason: req.reason,
            visitCategory: req.visitCategory || "new",
            dateTime: req.dateTime,
            status: "Confirmed",
          });
          pushNotification("Appointment confirmed:", `${req.patientName} (${req.dateTime})`, "doctor-appointments.html");
        }
        store.save();
        renderStats();
        renderDashboardRequests();
        renderDemographics();
      });
    }

    const renderTodaySchedule = () => {
      const tbody = document.getElementById("dashboard-schedule-tbody");
      if (!tbody) return;
      const rows = store.state.todaySchedule || [];
      tbody.innerHTML = "";

      rows.forEach((item) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><img src="${escapeHtml(item.photo)}" alt="" class="patient-photo" /></td>
          <td><span class="patient-name" data-i18n-skip>${escapeHtml(item.name)}</span></td>
          <td><span class="time-badge${item.ongoing ? " ongoing" : ""}">${escapeHtml(item.time)}</span></td>
        `;
        tbody.appendChild(tr);
      });
    };

    const classifyVisitCategory = (visit) => {
      if (visit && visit.visitCategory) return visit.visitCategory;
      const text = `${visit?.reason || ""} ${visit?.diagnosis || ""}`.toLowerCase();
      if (text.includes("follow") || text.includes("post-treatment") || text.includes("check")) {
        return "followup";
      }
      if (text.includes("review") || text.includes("monitoring") || text.includes("stress")) {
        return "returning";
      }
      return "new";
    };

    const computePatientSummary = () => {
      const baseCategories = (store.state.patientDemographics || [
        { key: "new", label: "New Patients", dotClass: "dot-new", color: "var(--color-accent)" },
        { key: "returning", label: "Returning Patients", dotClass: "dot-old", color: "var(--color-primary)" },
        { key: "followup", label: "Follow-up Visits", dotClass: "dot-total", color: "var(--color-text)" },
      ]).map((cat, idx) => ({
        key: cat.key || ["new", "returning", "followup"][idx] || `cat-${idx}`,
        label: cat.label,
        dotClass: cat.dotClass,
        color: cat.color,
        count: 0,
        percent: 0,
      }));

      const byKey = new Map(baseCategories.map((c) => [c.key, c]));

      const allVisits = [];
      (store.state.upcomingAppointments || []).forEach((app) => allVisits.push(app));
      (store.state.appointmentRequests || []).forEach((req) => allVisits.push(req));

      const weeks = store.state.calendar?.weeks || {};
      Object.values(weeks).forEach((weekSlots) => {
        Object.values(weekSlots).forEach((dayMap) => {
          Object.values(dayMap).forEach((slot) => {
            if (slot && slot.type === "event" && slot.status === "completed") {
              allVisits.push(slot);
            }
          });
        });
      });

      allVisits.forEach((visit) => {
        const key = classifyVisitCategory(visit);
        const target = byKey.get(key) || baseCategories[0];
        if (target) target.count += 1;
      });

      const total = baseCategories.reduce((sum, c) => sum + c.count, 0);
      if (total > 0) {
        const exact = baseCategories.map((c) => (c.count / total) * 100);
        const floored = exact.map((val) => Math.floor(val));
        let remainder = 100 - floored.reduce((a, b) => a + b, 0);
        const order = exact
          .map((val, i) => ({ i, frac: val - floored[i] }))
          .sort((a, b) => b.frac - a.frac);
        for (let k = 0; k < remainder; k++) {
          floored[order[k % order.length].i] += 1;
        }
        baseCategories.forEach((c, i) => {
          c.percent = floored[i];
        });
      }

      return { categories: baseCategories, total };
    };

    const renderDemographics = () => {
      const donut = document.getElementById("patients-donut");
      const legend = document.getElementById("patients-legend");
      const wrapper = document.getElementById("patients-donut-wrapper");
      const tooltip = document.getElementById("patients-donut-tooltip");
      const subtitle = document.getElementById("patients-summary-subtitle");
      if (!donut || !legend) return;

      const { categories, total } = computePatientSummary();
      if (subtitle) {
        subtitle.textContent = `${total} ${total === 1 ? "visit" : "visits"}`;
      }

      const size = 180;
      const cx = size / 2;
      const cy = size / 2;
      const radius = 66;
      const strokeWidth = 28;
      const circumference = 2 * Math.PI * radius;

      let cumulativeLength = 0;
      const segmentsHtml = categories
        .map((cat, idx) => {
          if (total === 0 || cat.count === 0) return "";
          const segLength = (cat.count / total) * circumference;
          const dashArray = `${segLength.toFixed(2)} ${(circumference - segLength).toFixed(2)}`;
          const dashOffset = (-cumulativeLength).toFixed(2);
          cumulativeLength += segLength;

          return `
            <circle
              class="donut-segment"
              data-index="${idx}"
              cx="${cx}"
              cy="${cy}"
              r="${radius}"
              fill="none"
              stroke="${cat.color}"
              stroke-width="${strokeWidth}"
              stroke-dasharray="${dashArray}"
              stroke-dashoffset="${dashOffset}"
              tabindex="0"
              role="button"
              aria-label="${escapeHtml(cat.label)}: ${cat.count} (${cat.percent}%)"
            />
          `;
        })
        .join("");

      donut.innerHTML = `
        <svg class="donut-svg" viewBox="0 0 ${size} ${size}" aria-hidden="true">
          <circle
            class="donut-track"
            cx="${cx}"
            cy="${cy}"
            r="${radius}"
            fill="none"
            stroke-width="${strokeWidth}"
          />
          <g transform="rotate(-90 ${cx} ${cy})">
            ${segmentsHtml}
          </g>
        </svg>
        <div class="donut-center" aria-hidden="true">
          <span class="donut-center-value" id="donut-center-value">${total}</span>
          <span class="donut-center-label" id="donut-center-label">Total Visits</span>
        </div>
      `;

      donut.setAttribute(
        "aria-label",
        total > 0
          ? categories.map((d) => `${d.percent}% ${d.label.toLowerCase()} (${d.count})`).join(", ")
          : "No patient visits recorded"
      );

      legend.innerHTML = categories
        .map(
          (d, idx) => `
            <li data-index="${idx}" tabindex="0" role="button" aria-label="${escapeHtml(d.label)}: ${d.count} (${d.percent}%)">
              <span class="dot ${d.dotClass}"></span>
              <span class="legend-text">${escapeHtml(d.label)}</span>
              <span class="legend-metric">${d.count} (${d.percent}%)</span>
            </li>
          `
        )
        .join("");

      const centerValEl = document.getElementById("donut-center-value");
      const centerLblEl = document.getElementById("donut-center-label");
      const segmentEls = Array.from(donut.querySelectorAll(".donut-segment"));
      const legendEls = Array.from(legend.querySelectorAll("li"));
      let pinnedIndex = null;

      const setActiveSlice = (idx, pointerEvent = null) => {
        const hasSelection = idx !== null && categories[idx];

        segmentEls.forEach((seg) => {
          const segIdx = Number(seg.dataset.index);
          seg.classList.toggle("is-active", hasSelection && segIdx === idx);
          seg.classList.toggle("is-dimmed", hasSelection && segIdx !== idx);
        });

        legendEls.forEach((li) => {
          const liIdx = Number(li.dataset.index);
          li.classList.toggle("is-active", hasSelection && liIdx === idx);
        });

        if (centerValEl && centerLblEl) {
          if (hasSelection) {
            centerValEl.textContent = `${categories[idx].percent}%`;
            centerLblEl.textContent = categories[idx].label;
          } else {
            centerValEl.textContent = String(total);
            centerLblEl.textContent = "Total Visits";
          }
        }

        if (tooltip && wrapper) {
          if (hasSelection) {
            const item = categories[idx];
            tooltip.innerHTML = `<strong>${escapeHtml(item.label)}</strong>: ${item.count} ${item.count === 1 ? "visit" : "visits"} (${item.percent}%)`;
            tooltip.hidden = false;

            if (pointerEvent && typeof pointerEvent.clientX === "number") {
              const rect = wrapper.getBoundingClientRect();
              const x = Math.min(Math.max(pointerEvent.clientX - rect.left, 48), rect.width - 48);
              const y = Math.max(pointerEvent.clientY - rect.top - 14, 12);
              tooltip.style.left = `${x}px`;
              tooltip.style.top = `${y}px`;
            } else {
              tooltip.style.left = "50%";
              tooltip.style.top = "8px";
            }
          } else {
            tooltip.hidden = true;
          }
        }
      };

      const bindInteractiveItem = (el) => {
        const idx = Number(el.dataset.index);
        el.addEventListener("mouseenter", (e) => setActiveSlice(idx, e));
        el.addEventListener("mousemove", (e) => setActiveSlice(idx, e));
        el.addEventListener("mouseleave", () => setActiveSlice(pinnedIndex));
        el.addEventListener("focus", () => setActiveSlice(idx));
        el.addEventListener("blur", () => setActiveSlice(pinnedIndex));
        el.addEventListener("click", () => {
          pinnedIndex = pinnedIndex === idx ? null : idx;
          setActiveSlice(pinnedIndex);
        });
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pinnedIndex = pinnedIndex === idx ? null : idx;
            setActiveSlice(pinnedIndex);
          }
        });
      };

      segmentEls.forEach(bindInteractiveItem);
      legendEls.forEach(bindInteractiveItem);
    };

    const renderDashboardReviews = () => {
      const avgEl = document.getElementById("dashboard-review-average");
      const barsEl = document.getElementById("dashboard-review-bars");
      const rev = store.state.reviewsData;
      if (!avgEl || !barsEl || !rev) return;

      avgEl.innerHTML = `
        ${escapeHtml(rev.average)} ${starsHtml(rev.average)}
        <span>Based on ${rev.totalCount} verified reviews</span>
      `;

      barsEl.innerHTML = rev.breakdown
        .map(
          (b) =>
            `<li><span>${b.stars} ${b.stars === 1 ? "star" : "stars"}</span><progress value="${b.percent}" max="100"></progress></li>`
        )
        .join("");

      // Latest reviews written by this doctor's own patients
      let latestEl = document.getElementById("dashboard-latest-reviews");
      if (!latestEl) {
        latestEl = document.createElement("ul");
        latestEl.id = "dashboard-latest-reviews";
        latestEl.className = "dashboard-latest-reviews";
        barsEl.insertAdjacentElement("afterend", latestEl);
      }
      const latest = (rev.reviews || []).filter((r) => r.real).slice(0, 2);
      latestEl.hidden = latest.length === 0;
      latestEl.innerHTML = latest
        .map(
          (r) => `
            <li>
              <strong data-i18n-skip>${escapeHtml(r.patientName)}</strong>
              <span class="stars" aria-label="${r.rating} out of 5 stars">${"&#9733;".repeat(r.rating)}${"&#9734;".repeat(Math.max(0, 5 - r.rating))}</span>
              ${r.comment ? `<p data-i18n-skip>${escapeHtml(r.comment)}</p>` : ""}
            </li>`,
        )
        .join("");
    };

    /* Month calendar: real current month, ‹ › navigation, a marker on days
     * with appointments (click opens that week in the calendar page). */
    let miniOffset = 0;
    const renderMiniCalendar = () => {
      const table = document.getElementById("dashboard-mini-calendar");
      if (!table) return;
      const now = new Date();
      const view = new Date(now.getFullYear(), now.getMonth() + miniOffset, 1);

      const marks = {};
      []
        .concat(store.state.upcomingAppointments || [], store.state.appointmentRequests || [])
        .forEach((a) => {
          const p = parseApptDateTime(a);
          if (!p) return;
          const label = `${a.patientName}${a.time ? ` ${a.time}` : ""}`;
          marks[p.iso] = marks[p.iso] ? `${marks[p.iso]}, ${label}` : label;
        });

      if (window.TABIBI_UI) {
        window.TABIBI_UI.renderMonthCalendar(table, {
          year: view.getFullYear(),
          month: view.getMonth(),
          marks,
          onNavigate(delta) {
            miniOffset += delta;
            renderMiniCalendar();
          },
          onSelect(iso) {
            window.location.href = `doctor-calendar.html?date=${encodeURIComponent(iso)}`;
          },
        });
      }
    };

    renderStats();
    renderNextPatient();
    renderDashboardRequests();
    renderTodaySchedule();
    renderDemographics();
    renderDashboardReviews();
    renderMiniCalendar();

    /* =====================================================================
     * ADDED: calendar sync on refuse + working Reschedule button
     * ===================================================================== */
    if (reqListEl) {
      reqListEl.addEventListener(
        "click",
        (event) => {
          if (!event.target.closest(".btn-refuse")) return;
          const li = event.target.closest("li.request");
          if (!li) return;
          const req = (store.state.appointmentRequests || []).find(
            (r) => r.id === li.dataset.reqId,
          );
          if (req) removeCalendarEventsFor(req);
        },
        true,
      );

      // after accept / refuse (original handler already ran) refresh the
      // date-driven widgets
      reqListEl.addEventListener("click", (event) => {
        if (!event.target.closest(".btn-accept, .btn-refuse")) return;
        syncDynamicDates();
        renderStats();
        renderNextPatient();
        renderTodaySchedule();
        renderDemographics();
        renderMiniCalendar();
      });
    }

    const nextPatientCard = document.getElementById("next-patient-card");
    if (nextPatientCard) {
      nextPatientCard.addEventListener("click", (event) => {
        const link = event.target.closest('a[href="doctor-calendar.html"]');
        if (!link) return;
        event.preventDefault();
        const np = store.state.nextPatient;
        const match = (store.state.upcomingAppointments || []).find(
          (a) => np && a.patientName === np.name,
        );
        openRescheduleDialog(match ? match.id : "");
      });
    }

    document.addEventListener("tabibi:appointments-changed", () => {
      syncDynamicDates();
      renderStats();
      renderNextPatient();
      renderDashboardRequests();
      renderTodaySchedule();
      renderDemographics();
      renderDashboardReviews();
      renderMiniCalendar();
    });
    document.addEventListener("tabibi:language-changed", renderMiniCalendar);
  }

  /* =========================================================================
   * 4. PAGE: Doctor Appointments (doctor-appointments.html)
   * ========================================================================= */
  function initAppointmentsPage() {
    const requestList = document.getElementById("appointments-request-list");
    const upcomingBody = document.getElementById("upcoming-appointments-tbody");
    if (!requestList || !upcomingBody) return;

    const requestCount = document.getElementById("requests-count");
    const upcomingCount = document.getElementById("upcoming-count");

    const renderAppointments = () => {
      const requests = store.state.appointmentRequests || [];
      const upcoming = store.state.upcomingAppointments || [];

      if (requestCount) requestCount.textContent = String(requests.length);
      if (upcomingCount) upcomingCount.textContent = String(upcoming.length);

      requestList.innerHTML = "";
      if (requests.length === 0) {
        requestList.innerHTML = `<li class="empty-state"><p class="patient-diagnosis">No pending appointment requests.</p></li>`;
      } else {
        requests.forEach((req) => {
          const li = document.createElement("li");
          li.className = "request";
          li.dataset.reqId = req.id;
          li.innerHTML = `
            <img src="${escapeHtml(req.photo)}" alt="" class="patient-photo" />
            <div class="request-info">
              <p class="patient-name" data-i18n-skip>${escapeHtml(req.patientName)}</p>
              <p class="patient-diagnosis" data-i18n-skip>${escapeHtml(req.reason)} · ${escapeHtml(req.dateTime)}</p>
            </div>
            <div class="request-actions">
              <button type="button" class="btn-accept" aria-label="Accept ${escapeHtml(req.patientName)}">Accept</button>
              <button type="button" class="btn-refuse" aria-label="Refuse ${escapeHtml(req.patientName)}">Refuse</button>
            </div>
          `;
          requestList.appendChild(li);
        });
      }

      upcomingBody.innerHTML = "";
      if (upcoming.length === 0) {
        upcomingBody.innerHTML = `<tr><td colspan="6"><span class="patient-diagnosis">No upcoming appointments scheduled.</span></td></tr>`;
      } else {
        upcoming.forEach((app) => {
          const tr = document.createElement("tr");
          tr.dataset.appId = app.id;
          tr.innerHTML = `
            <td><img src="${escapeHtml(app.photo)}" alt="" class="patient-photo" /></td>
            <td><span class="patient-name" data-i18n-skip>${escapeHtml(app.patientName)}</span></td>
            <td><span class="patient-diagnosis" data-i18n-skip>${escapeHtml(app.reason)}</span></td>
            <td data-i18n-skip>${escapeHtml(app.dateTime)}</td>
            <td><span class="status-badge confirmed">${escapeHtml(app.status)}</span></td>
            <td class="row-actions">
              <a href="doctor-chat.html" class="btn btn-small">Chat</a>
              <button type="button" class="btn-refuse btn-small" aria-label="Cancel appointment with ${escapeHtml(app.patientName)}">Cancel</button>
            </td>
          `;
          upcomingBody.appendChild(tr);
        });
      }
    };

    requestList.addEventListener("click", (event) => {
      const acceptBtn = event.target.closest(".btn-accept");
      const refuseBtn = event.target.closest(".btn-refuse");
      if (!acceptBtn && !refuseBtn) return;

      const item = event.target.closest("li.request");
      if (!item) return;

      const idx = store.state.appointmentRequests.findIndex(
        (r) => r.id === item.dataset.reqId
      );
      if (idx === -1) return;

      const [req] = store.state.appointmentRequests.splice(idx, 1);
      if (req.sharedAppointmentId) {
        sharedAppointmentAction(req.sharedAppointmentId, acceptBtn ? "confirmed" : "declined");
        if (acceptBtn) {
          pushNotification(
            "Appointment confirmed:",
            `${req.patientName} · ${req.dateTime}`,
            "doctor-appointments.html"
          );
        }
      } else if (acceptBtn) {
        store.state.upcomingAppointments.push({
          id: `app-${Date.now()}`,
          patientName: req.patientName,
          photo: req.photo,
          reason: req.reason,
          visitCategory: req.visitCategory || "new",
          dateTime: req.dateTime,
          status: "Confirmed",
        });
        pushNotification(
          "Appointment confirmed:",
          `${req.patientName} · ${req.dateTime}`,
          "doctor-appointments.html"
        );
      }

      store.save();
      renderAppointments();
      document.dispatchEvent(new CustomEvent("tabibi:appointments-changed"));
    });

    upcomingBody.addEventListener("click", (event) => {
      const cancelBtn = event.target.closest(".btn-refuse");
      if (!cancelBtn) return;
      const tr = cancelBtn.closest("tr");
      if (!tr) return;

      const idx = store.state.upcomingAppointments.findIndex(
        (a) => a.id === tr.dataset.appId
      );
      if (idx !== -1) {
        const [app] = store.state.upcomingAppointments.splice(idx, 1);
        if (app.sharedAppointmentId) {
          sharedAppointmentAction(app.sharedAppointmentId, "cancelled");
        }
        store.save();
        renderAppointments();
      }
    });

    renderAppointments();

    /* =====================================================================
     * ADDED: calendar sync on refuse/cancel + working Reschedule button
     * ===================================================================== */
    requestList.addEventListener(
      "click",
      (event) => {
        if (!event.target.closest(".btn-refuse")) return;
        const item = event.target.closest("li.request");
        if (!item) return;
        const req = (store.state.appointmentRequests || []).find(
          (r) => r.id === item.dataset.reqId,
        );
        if (req) removeCalendarEventsFor(req);
      },
      true,
    );

    upcomingBody.addEventListener(
      "click",
      (event) => {
        if (!event.target.closest(".btn-refuse")) return;
        const tr = event.target.closest("tr");
        if (!tr) return;
        const app = (store.state.upcomingAppointments || []).find(
          (a) => a.id === tr.dataset.appId,
        );
        if (app) removeCalendarEventsFor(app);
      },
      true,
    );

    const addRescheduleButtons = () => {
      upcomingBody.querySelectorAll("tr[data-app-id]").forEach((tr) => {
        const actions = tr.querySelector(".row-actions");
        if (!actions || actions.querySelector(".btn-reschedule")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-small btn-reschedule";
        btn.textContent = "Reschedule";
        const cancelBtn = actions.querySelector(".btn-refuse");
        actions.insertBefore(btn, cancelBtn || null);
      });
    };
    new MutationObserver(addRescheduleButtons).observe(upcomingBody, {
      childList: true,
    });
    addRescheduleButtons();

    upcomingBody.addEventListener("click", (event) => {
      const btn = event.target.closest(".btn-reschedule");
      if (!btn) return;
      const tr = btn.closest("tr");
      if (tr) openRescheduleDialog(tr.dataset.appId);
    });

    document.addEventListener("tabibi:appointments-changed", renderAppointments);
  }

  /* =========================================================================
   * 5. PAGE: Doctor Calendar (doctor-calendar.html)
   * ========================================================================= */
  function initCalendarPage() {
    const calendarSection = document.querySelector(".calendar-week");
    if (!calendarSection) return;

    const calData = store.state.calendar;
    const weekTitle = document.getElementById("week-title");
    const gridHead = document.getElementById("week-grid-head");
    const gridBody = document.getElementById("week-grid-tbody");
    const navButtons = calendarSection.querySelectorAll(".week-nav .btn-nav");

    const baseMonday = new Date(`${calData.baseMonday}T00:00:00`);
    let weekOffset = 0;

    // doctor-calendar.html?date=YYYY-MM-DD opens the week of that date
    const requestedDate = new URLSearchParams(window.location.search).get("date");
    if (requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      const cell = calendarCellFor(requestedDate, 0);
      if (cell) weekOffset = cell.week;
    }

    const MONTHS_EN = {
      january: "01",
      february: "02",
      march: "03",
      april: "04",
      may: "05",
      june: "06",
      july: "07",
      august: "08",
      september: "09",
      october: "10",
      november: "11",
      december: "12",
    };

    const toLocalIsoDate = (dateObj) => {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    };

    const getBlockedSlotIsoDate = (slot) => {
      if (!slot) return "";
      if (slot.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(slot.isoDate)) {
        return slot.isoDate;
      }
      if (typeof slot.date === "string") {
        const trimmed = slot.date.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
        const m = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
        if (m) {
          const monthNum = MONTHS_EN[m[2].toLowerCase()];
          if (monthNum) {
            return `${m[3]}-${monthNum}-${String(Number(m[1])).padStart(2, "0")}`;
          }
        }
      }
      return "";
    };

    const parseHourInt = (hhmm, fallback) => {
      if (!hhmm || typeof hhmm !== "string") return fallback;
      const h = parseInt(hhmm.split(":")[0], 10);
      return Number.isNaN(h) ? fallback : h;
    };

    const toMinutes = (hhmm) => {
      if (!hhmm || typeof hhmm !== "string") return null;
      const parts = hhmm.split(":");
      if (parts.length < 2) return null;
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (Number.isNaN(h) || Number.isNaN(m)) return null;
      return h * 60 + m;
    };

    const findBlockedSlotForCell = (cellIsoDate, hour) => {
      const rowStart = toMinutes(hour);
      if (rowStart === null) return null;
      const rowEnd = rowStart + 60;

      return (
        (calData.blockedSlots || []).find((blk) => {
          if (getBlockedSlotIsoDate(blk) !== cellIsoDate) return false;
          const bStart = toMinutes(blk.from);
          const bEnd = toMinutes(blk.to);
          if (bStart === null || bEnd === null) return false;
          return bStart < rowEnd && bEnd > rowStart;
        }) || null
      );
    };

    const getScheduleHours = () => {
      const enabledDays = (calData.workingHours || []).filter((d) => d.enabled);
      let startHour = 9;
      let endHour = 17;

      if (enabledDays.length > 0) {
        startHour = Math.min(...enabledDays.map((d) => parseHourInt(d.start, 9)));
        endHour = Math.max(...enabledDays.map((d) => parseHourInt(d.end, 17)));
      }

      const hourSet = new Set();
      for (let h = startHour; h < Math.max(endHour, startHour + 1); h++) {
        hourSet.add(`${String(h).padStart(2, "0")}:00`);
      }

      Object.values(calData.weeks || {}).forEach((weekSlots) => {
        Object.keys(weekSlots || {}).forEach((h) => hourSet.add(h));
      });

      (calData.blockedSlots || []).forEach((blk) => {
        const startH = parseHourInt(blk.from, 9);
        const endParts = (blk.to || "").split(":");
        const endH = parseInt(endParts[0], 10);
        const endM = parseInt(endParts[1] || "0", 10);
        const lastH = Number.isNaN(endH) ? startH : endM > 0 ? endH : endH - 1;
        for (let h = startH; h <= Math.max(startH, lastH); h++) {
          if (h >= 0 && h <= 23) {
            hourSet.add(`${String(h).padStart(2, "0")}:00`);
          }
        }
      });

      return Array.from(hourSet).sort();
    };

    const isSlotWithinWorkingHours = (dayIndex, hour) => {
      const dayCfg = workingHoursForColumn(calData, dayIndex);
      if (!dayCfg || !dayCfg.enabled) return false;
      const start = (dayCfg.start || "09:00").slice(0, 5);
      const end = (dayCfg.end || "17:00").slice(0, 5);
      return hour >= start && hour < end;
    };

    const renderWeek = () => {
      const start = new Date(baseMonday);
      start.setDate(baseMonday.getDate() + weekOffset * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);

      const fmtMonth = new Intl.DateTimeFormat(uiLocale(), { month: "long" });
      if (weekTitle) {
        const startMonth = fmtMonth.format(start);
        const endMonth = fmtMonth.format(end);
        weekTitle.textContent =
          startMonth === endMonth
            ? `${start.getDate()} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`
            : `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
      }

      if (gridHead) {
        const ths = calData.dayNames
          .map((dayName, idx) => {
            const d = new Date(start);
            d.setDate(start.getDate() + idx);
            const localName = new Intl.DateTimeFormat(uiLocale(), { weekday: "short" }).format(d);
            return `<th scope="col" data-i18n-skip><span class="day-name">${escapeHtml(localName || dayName)}</span><span class="day-number">${d.getDate()}</span></th>`;
          })
          .join("");
        gridHead.innerHTML = `<tr><th class="corner" scope="col">Time</th>${ths}</tr>`;
      }

      if (gridBody) {
        const hoursList = getScheduleHours();
        calData.hours = hoursList;
        const weekSlots = calData.weeks[String(weekOffset)] || {};
        const weekDayIsos = [];
        for (let d = 0; d < 7; d++) {
          const cellDate = new Date(start);
          cellDate.setDate(start.getDate() + d);
          weekDayIsos.push(toLocalIsoDate(cellDate));
        }

        gridBody.innerHTML = hoursList
          .map((hour) => {
            const rowSlots = weekSlots[hour] || {};
            let tds = "";
            for (let d = 0; d < 7; d++) {
              const slot = rowSlots[d];
              const blockedSlot = findBlockedSlotForCell(weekDayIsos[d], hour);

              if (slot && slot.type === "event") {
                tds += `
                  <td>
                    <a href="doctor-appointments.html" class="event ${slot.status}">
                      <span class="event-time">${escapeHtml(slot.time)}</span>
                      <span class="event-name">${escapeHtml(slot.name)}</span>
                      <span class="event-diagnosis">${escapeHtml(slot.diagnosis)}</span>
                      <span class="event-status">${escapeHtml(slot.statusLabel)}</span>
                    </a>
                  </td>
                `;
              } else if (blockedSlot) {
                tds += `<td class="blocked" title="${escapeHtml(`${blockedSlot.reason} (${blockedSlot.from} – ${blockedSlot.to})`)}" data-block-id="${escapeHtml(blockedSlot.id || "")}">${escapeHtml(blockedSlot.reason)}</td>`;
              } else if (slot && slot.type === "blocked") {
                tds += `<td class="blocked">${escapeHtml(slot.label)}</td>`;
              } else if (slot && slot.type === "off") {
                tds += `<td class="off"></td>`;
              } else {
                const active = isSlotWithinWorkingHours(d, hour);
                tds += active ? `<td></td>` : `<td class="off"></td>`;
              }
            }
            return `<tr><th class="hour" scope="row">${hour}</th>${tds}</tr>`;
          })
          .join("");
      }
    };

    renderWeek();

    if (navButtons.length === 3) {
      navButtons[0].addEventListener("click", () => {
        weekOffset -= 1;
        renderWeek();
      });
      navButtons[1].addEventListener("click", () => {
        weekOffset = 0;
        renderWeek();
      });
      navButtons[2].addEventListener("click", () => {
        weekOffset += 1;
        renderWeek();
      });
    }

    // Working Hours Dynamic Render + HTML & JS Validation
    const hoursTbody = document.getElementById("working-hours-tbody");
    const slotSelect = document.getElementById("slot-duration");
    const hoursForm = document.getElementById("working-hours-form");
    const hoursStatus = document.getElementById("hours-form-status");

    if (hoursTbody && calData.workingHours) {
      hoursTbody.innerHTML = calData.workingHours
        .map(
          (row, idx) => `
          <tr data-day-index="${idx}">
            <th><label class="check"><input type="checkbox" ${row.enabled ? "checked" : ""} /> ${escapeHtml(row.day)}</label></th>
            <td><input type="time" value="${row.start}" aria-label="${escapeHtml(row.day)} start time" required /></td>
            <td><input type="time" value="${row.end}" aria-label="${escapeHtml(row.day)} end time" required /></td>
          </tr>
        `
        )
        .join("");
    }

    if (slotSelect) {
      slotSelect.value = calData.slotDuration || "30";
    }

    if (hoursForm && hoursTbody) {
      hoursForm.addEventListener("submit", (event) => {
        event.preventDefault();
        hideStatusBanner(hoursStatus);

        const rows = Array.from(hoursTbody.querySelectorAll("tr"));
        let enabledCount = 0;
        let isValid = true;
        const updated = [];

        rows.forEach((tr, idx) => {
          const cb = tr.querySelector('input[type="checkbox"]');
          const timeInputs = tr.querySelectorAll('input[type="time"]');
          const startInput = timeInputs[0];
          const endInput = timeInputs[1];
          startInput.removeAttribute("aria-invalid");
          endInput.removeAttribute("aria-invalid");

          const dayName = calData.workingHours[idx]?.day || `Day ${idx + 1}`;
          const enabled = cb.checked;
          const start = startInput.value;
          const end = endInput.value;

          if (enabled) {
            enabledCount++;
            if (!start || !end || start >= end) {
              isValid = false;
              startInput.setAttribute("aria-invalid", "true");
              endInput.setAttribute("aria-invalid", "true");
            }
          }
          updated.push({ day: dayName, enabled, start, end });
        });

        if (enabledCount === 0) {
          showStatusBanner(
            hoursStatus,
            "Please select at least one active working day.",
            "error"
          );
          return;
        }

        if (!isValid) {
          showStatusBanner(
            hoursStatus,
            "Each active day must have a valid start time earlier than the end time.",
            "error"
          );
          return;
        }

        calData.workingHours = updated;
        if (slotSelect) calData.slotDuration = slotSelect.value;
        store.save();
        renderWeek();
        showStatusBanner(
          hoursStatus,
          "Working hours and consultation duration saved.",
          "success"
        );
      });
    }

    // Block Unavailable Time Dynamic Render + HTML & JS Validation
    const blockForm = document.getElementById("block-time-form");
    const blockList = document.getElementById("blocked-slots-list");
    const blockDateInput = document.getElementById("block-date");
    const blockFromInput = document.getElementById("block-from");
    const blockToInput = document.getElementById("block-to");
    const blockReasonInput = document.getElementById("block-reason");
    const blockStatus = document.getElementById("block-form-status");

    const renderBlockedSlots = () => {
      if (!blockList) return;
      const slots = calData.blockedSlots || [];
      blockList.innerHTML = "";

      if (slots.length === 0) {
        blockList.innerHTML = `<li class="empty-state"><span class="patient-diagnosis">No blocked time slots.</span></li>`;
        return;
      }

      slots.forEach((slot) => {
        const li = document.createElement("li");
        li.dataset.blockId = slot.id;
        li.innerHTML = `
          <div>
            <p class="patient-name">${escapeHtml(slot.reason)}</p>
            <p class="patient-diagnosis">${escapeHtml(slot.date)} · ${escapeHtml(slot.from)} – ${escapeHtml(slot.to)}</p>
          </div>
          <button type="button" class="btn-refuse btn-small" aria-label="Remove ${escapeHtml(slot.reason)}">Remove</button>
        `;
        blockList.appendChild(li);
      });
    };

    renderBlockedSlots();

    if (blockList) {
      blockList.addEventListener("click", (event) => {
        const removeBtn = event.target.closest(".btn-refuse");
        if (!removeBtn) return;
        const li = removeBtn.closest("li");
        if (!li) return;
        const idx = calData.blockedSlots.findIndex(
          (b) => b.id === li.dataset.blockId
        );
        if (idx !== -1) {
          calData.blockedSlots.splice(idx, 1);
          store.save();
          renderBlockedSlots();
          renderWeek();
        }
      });
    }

    if (blockForm) {
      [
        [blockDateInput, "err-block-date"],
        [blockFromInput, "err-block-from"],
        [blockToInput, "err-block-to"],
        [blockReasonInput, "err-block-reason"],
      ].forEach(([el, errId]) => {
        if (!el) return;
        el.addEventListener("input", () => setFieldError(el, errId, ""));
        el.addEventListener("change", () => setFieldError(el, errId, ""));
      });

      blockForm.addEventListener("submit", (event) => {
        event.preventDefault();
        hideStatusBanner(blockStatus);

        const dateVal = blockDateInput?.value || "";
        const fromVal = blockFromInput?.value || "";
        const toVal = blockToInput?.value || "";
        const reasonVal = blockReasonInput?.value.trim() || "";

        let isValid = true;
        let firstInvalid = null;
        const fail = (el, errId, msg) => {
          setFieldError(el, errId, msg);
          isValid = false;
          if (!firstInvalid && el) firstInvalid = el;
        };

        if (!dateVal) {
          fail(blockDateInput, "err-block-date", "Please select a date.");
        }
        if (!fromVal) {
          fail(blockFromInput, "err-block-from", "Select a start time.");
        }
        if (!toVal) {
          fail(blockToInput, "err-block-to", "Select an end time.");
        } else if (fromVal && fromVal >= toVal) {
          fail(
            blockToInput,
            "err-block-to",
            "End time must be later than start time."
          );
        }
        if (reasonVal.length < 3) {
          fail(
            blockReasonInput,
            "err-block-reason",
            "Please enter a reason (at least 3 characters)."
          );
        }

        if (!isValid) {
          showStatusBanner(
            blockStatus,
            "Please fix the highlighted errors before blocking the time slot.",
            "error"
          );
          if (firstInvalid) firstInvalid.focus();
          return;
        }

        const formattedDate = new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date(`${dateVal}T00:00:00`));

        calData.blockedSlots.push({
          id: `blk-${Date.now()}`,
          isoDate: dateVal,
          reason: reasonVal,
          date: formattedDate,
          from: fromVal,
          to: toVal,
        });

        const targetDate = new Date(`${dateVal}T00:00:00`);
        if (!Number.isNaN(targetDate.getTime()) && !Number.isNaN(baseMonday.getTime())) {
          const baseUtc = Date.UTC(
            baseMonday.getFullYear(),
            baseMonday.getMonth(),
            baseMonday.getDate()
          );
          const targetUtc = Date.UTC(
            targetDate.getFullYear(),
            targetDate.getMonth(),
            targetDate.getDate()
          );
          const diffDays = Math.round((targetUtc - baseUtc) / (24 * 60 * 60 * 1000));
          weekOffset = Math.floor(diffDays / 7);
        }

        store.save();
        renderBlockedSlots();
        renderWeek();
        blockForm.reset();
        showStatusBanner(blockStatus, "Time slot blocked successfully.", "success");
      });
    }

    /* =====================================================================
     * ADDED: dynamic calendar (driven by working hours, slot duration,
     * blocked slots and the real appointments instead of the static data)
     * ===================================================================== */
    const renderDynamicWeek = () => {
      if (!gridBody) return;
      const weekStart = new Date(baseMonday);
      weekStart.setDate(baseMonday.getDate() + weekOffset * 7);
      const weekIsos = [];
      for (let d = 0; d < 7; d++) {
        const cell = new Date(weekStart);
        cell.setDate(weekStart.getDate() + d);
        weekIsos.push(toLocalIsoDate(cell));
      }

      // rows follow the saved consultation duration (15 / 30 / 60 min ...)
      const step = Math.min(
        240,
        Math.max(5, parseInt(calData.slotDuration, 10) || 30),
      );
      const rowOf = (m) => Math.floor(m / step) * step;

      const wh = calData.workingHours || [];
      const enabled = wh.filter((d) => d.enabled);
      let startM = 9 * 60;
      let endM = 17 * 60;
      if (enabled.length > 0) {
        startM = Math.min(...enabled.map((d) => toMinutes(d.start) ?? 540));
        endM = Math.max(...enabled.map((d) => toMinutes(d.end) ?? 1020));
      }
      const rowSet = new Set();
      for (let m = rowOf(startM); m < Math.max(endM, startM + 1); m += step) {
        rowSet.add(m);
      }

      // working-hours entries are matched to calendar columns by day name
      // (dayNames: Sat..Fri); days without an enabled entry are not working days
      const cfgFor = (dayIdx) => workingHoursForColumn(calData, dayIdx);

      const isWorking = (dayIdx, rowStart) => {
        const cfg = cfgFor(dayIdx);
        if (!cfg || !cfg.enabled) return false;
        const s = toMinutes(cfg.start);
        const e = toMinutes(cfg.end);
        if (s === null || e === null) return false;
        return s < rowStart + step && e > rowStart;
      };

      const findBlocked = (iso, rowStart) =>
        (calData.blockedSlots || []).find((blk) => {
          if (getBlockedSlotIsoDate(blk) !== iso) return false;
          const s = toMinutes(blk.from);
          const e = toMinutes(blk.to);
          return s !== null && e !== null && s < rowStart + step && e > rowStart;
        }) || null;

      const cellEvents = {};
      const addEvent = (d, minutes, ev) => {
        const row = rowOf(minutes);
        (cellEvents[`${d}|${row}`] = cellEvents[`${d}|${row}`] || []).push(ev);
        rowSet.add(row);
      };
      const hhmm = (m) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;

      // real appointments: confirmed ones and pending requests, each with
      // its own status (no static demo events)
      const placeEvent = (app, status, statusLabel) => {
        const p = parseApptDateTime(app);
        if (!p || p.minutes === null) return;
        const c = calendarCellFor(p.iso, p.minutes);
        if (!c || c.week !== weekOffset) return;
        addEvent(c.day, p.minutes, {
          time: hhmm(p.minutes),
          name: app.patientName,
          diagnosis: app.reason,
          status,
          statusLabel,
        });
      };
      (store.state.upcomingAppointments || []).forEach((app) =>
        placeEvent(app, "confirmed", "Confirmed"),
      );
      (store.state.appointmentRequests || []).forEach((req) =>
        placeEvent(req, "pending", "Pending"),
      );

      // Only working days get a column. A day off keeps its column only
      // while it still holds an appointment, so no booking is hidden.
      const visibleDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => {
        const cfg = cfgFor(d);
        if (cfg && cfg.enabled) return true;
        return Object.keys(cellEvents).some((k) => k.startsWith(`${d}|`));
      });

      const rows = Array.from(rowSet)
        .filter((m) => m >= 0 && m < 24 * 60)
        .sort((a, b) => a - b);
      calData.hours = rows.map(hhmm);

      if (gridHead) {
        const ths = visibleDays
          .map((d) => {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + d);
            const localName = new Intl.DateTimeFormat(uiLocale(), { weekday: "short" }).format(day);
            return `<th scope="col" data-i18n-skip><span class="day-name">${escapeHtml(localName)}</span><span class="day-number">${day.getDate()}</span></th>`;
          })
          .join("");
        gridHead.innerHTML = `<tr><th class="corner" scope="col">Time</th>${ths}</tr>`;
      }

      if (visibleDays.length === 0) {
        gridBody.innerHTML = `<tr><td class="off">No working days configured.</td></tr>`;
        return;
      }

      gridBody.innerHTML = rows
        .map((rowStart) => {
          let tds = "";
          for (const d of visibleDays) {
            const evs = cellEvents[`${d}|${rowStart}`] || [];
            const blk = findBlocked(weekIsos[d], rowStart);
            if (evs.length > 0) {
              tds += `<td>${evs
                .map(
                  (slot) => `
                    <a href="doctor-appointments.html" class="event ${escapeHtml(slot.status)}">
                      <span class="event-time">${escapeHtml(slot.time)}</span>
                      <span class="event-name" data-i18n-skip>${escapeHtml(slot.name)}</span>
                      <span class="event-diagnosis" data-i18n-skip>${escapeHtml(slot.diagnosis)}</span>
                      <span class="event-status">${escapeHtml(slot.statusLabel)}</span>
                    </a>`,
                )
                .join("")}</td>`;
            } else if (blk) {
              tds += `<td class="blocked" title="${escapeHtml(`${blk.reason} (${blk.from} – ${blk.to})`)}" data-block-id="${escapeHtml(blk.id || "")}">${escapeHtml(blk.reason)}</td>`;
            } else {
              tds += isWorking(d, rowStart) ? `<td></td>` : `<td class="off"></td>`;
            }
          }
          return `<tr><th class="hour" scope="row">${hhmm(rowStart)}</th>${tds}</tr>`;
        })
        .join("");
    };

    renderDynamicWeek();

    // Registered after the original handlers, so they run after the data
    // has been updated.
    navButtons.forEach((btn) => btn.addEventListener("click", renderDynamicWeek));
    if (hoursForm) hoursForm.addEventListener("submit", () => renderDynamicWeek());
    if (slotSelect) {
      slotSelect.addEventListener("change", () => {
        calData.slotDuration = slotSelect.value;
        store.save();
        renderDynamicWeek();
      });
    }
    if (blockForm) blockForm.addEventListener("submit", () => renderDynamicWeek());
    if (blockList) blockList.addEventListener("click", () => renderDynamicWeek());
    document.addEventListener("tabibi:appointments-changed", renderDynamicWeek);
    document.addEventListener("tabibi:language-changed", () => {
      renderWeek();
      renderDynamicWeek();
    });

    // Reschedule button next to the week navigation
    const weekNavEl = calendarSection.querySelector(".week-nav");
    if (weekNavEl && !weekNavEl.querySelector(".btn-reschedule-open")) {
      const rb = document.createElement("button");
      rb.type = "button";
      rb.className = "btn btn-small btn-reschedule-open";
      rb.textContent = "Reschedule";
      rb.addEventListener("click", () => openRescheduleDialog(""));
      weekNavEl.appendChild(rb);
    }
  }

  /* =========================================================================
   * 6. PAGE: Doctor Prescriptions (doctor-prescriptions.html)
   * ========================================================================= */
  function initPrescriptionsPage() {
    const form = document.getElementById("prescription-form");
    const historyBody = document.getElementById("rx-history-tbody");
    if (!form || !historyBody) return;

    const patientSelect = document.getElementById("patient");
    const medInput = document.getElementById("medication");
    const dosageInput = document.getElementById("dosage");
    const instrInput = document.getElementById("instructions");
    const searchInput = document.getElementById("search-prescription");
    const formStatus = document.getElementById("rx-form-status");

    // Modal elements
    const modalBackdrop = document.getElementById("rx-modal-backdrop");
    const modalBody = document.getElementById("rx-modal-body");
    const modalClose = document.getElementById("rx-modal-close");

    // Populate patient select options dynamically from JS
    if (patientSelect && Array.isArray(store.state.patients)) {
      patientSelect.innerHTML = `<option value="">Choose a patient...</option>`;
      store.state.patients.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name;
        patientSelect.appendChild(opt);
      });
    }

    const renderPrescriptions = (filterQuery = "") => {
      const list = store.state.prescriptions || [];
      const q = filterQuery.trim().toLowerCase();
      const filtered = q
        ? list.filter(
            (rx) =>
              rx.patientName.toLowerCase().includes(q) ||
              rx.medication.toLowerCase().includes(q) ||
              rx.dosage.toLowerCase().includes(q)
          )
        : list;

      historyBody.innerHTML = "";
      if (filtered.length === 0) {
        historyBody.innerHTML = `<tr><td colspan="6"><span class="patient-diagnosis">No matching prescriptions found.</span></td></tr>`;
        return;
      }

      filtered.forEach((rx) => {
        const tr = document.createElement("tr");
        tr.dataset.rxId = rx.id;
        tr.innerHTML = `
          <td><span class="patient-name" data-i18n-skip>${escapeHtml(rx.patientName)}</span></td>
          <td data-i18n-skip>${escapeHtml(rx.medication)}</td>
          <td data-i18n-skip>${escapeHtml(rx.dosage)}</td>
          <td>${escapeHtml(rx.date)}</td>
          <td><span class="status-badge active">${escapeHtml(rx.status)}</span></td>
          <td class="row-actions"><button type="button" class="btn-nav btn-small">View</button></td>
        `;
        historyBody.appendChild(tr);
      });
    };

    renderPrescriptions();

    [
      [patientSelect, "err-rx-patient"],
      [medInput, "err-rx-medication"],
      [dosageInput, "err-rx-dosage"],
      [instrInput, "err-rx-instructions"],
    ].forEach(([el, errId]) => {
      if (!el) return;
      el.addEventListener("input", () => setFieldError(el, errId, ""));
      el.addEventListener("change", () => setFieldError(el, errId, ""));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(formStatus);

      const patientId = patientSelect?.value || "";
      const patientName =
        (store.state.patients || []).find((p) => p.id === patientId)?.name ||
        patientSelect?.options[patientSelect.selectedIndex]?.textContent.trim() ||
        "";
      const medication = medInput?.value.trim() || "";
      const dosage = dosageInput?.value.trim() || "";
      const instructions = instrInput?.value.trim() || "";

      let isValid = true;
      let firstInvalid = null;
      const fail = (el, errId, msg) => {
        setFieldError(el, errId, msg);
        isValid = false;
        if (!firstInvalid && el) firstInvalid = el;
      };

      if (!patientId) {
        fail(patientSelect, "err-rx-patient", "Please select a patient.");
      }
      if (medication.length < 2) {
        fail(
          medInput,
          "err-rx-medication",
          "Enter a valid medication name (at least 2 characters)."
        );
      }
      if (dosage.length < 3) {
        fail(
          dosageInput,
          "err-rx-dosage",
          "Enter dosage and frequency (at least 3 characters)."
        );
      }
      if (instructions.length < 10) {
        fail(
          instrInput,
          "err-rx-instructions",
          "Please provide clinical instructions (at least 10 characters)."
        );
      }

      if (!isValid) {
        showStatusBanner(
          formStatus,
          "Please correct the highlighted prescription fields.",
          "error"
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const today = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());

      const rx = {
        id: `RX-${Date.now().toString().slice(-6)}`,
        patientId,
        patientName,
        medication,
        dosage,
        date: today,
        status: "Active",
        instructions,
      };

      // A real patient receives it in their own record.
      const target = (store.state.patients || []).find((p) => p.id === patientId);
      if (target && target.real) {
        const result =
          typeof TABIBI_SYNC !== "undefined"
            ? TABIBI_SYNC.onDoctorCreatedPrescription(rx, patientId, DOCTOR_UID)
            : { ok: false };
        if (!result.ok) {
          showStatusBanner(
            formStatus,
            "You can only prescribe to patients who have an appointment with you.",
            "error"
          );
          return;
        }
      }

      store.state.prescriptions.unshift(rx);
      store.save();
      form.reset();
      renderPrescriptions(searchInput ? searchInput.value : "");
      showStatusBanner(
        formStatus,
        `Digital prescription for ${patientName} created and sent.`,
        "success"
      );
      pushNotification(
        "Prescription issued:",
        `${medication} for ${patientName}`,
        "doctor-prescriptions.html"
      );
    });

    historyBody.addEventListener("click", (event) => {
      const viewBtn = event.target.closest("button");
      if (!viewBtn) return;
      const tr = viewBtn.closest("tr");
      if (!tr) return;

      const rx = store.state.prescriptions.find(
        (item) => item.id === tr.dataset.rxId
      );
      if (!rx || !modalBackdrop || !modalBody) return;

      modalBody.innerHTML = `
        <dl class="patient-info">
          <dt>Patient</dt><dd>${escapeHtml(rx.patientName)}</dd>
          <dt>Medication</dt><dd>${escapeHtml(rx.medication)}</dd>
          <dt>Dosage</dt><dd>${escapeHtml(rx.dosage)}</dd>
          <dt>Issued On</dt><dd>${escapeHtml(rx.date)}</dd>
          <dt>Status</dt><dd><span class="status-badge active">${escapeHtml(rx.status)}</span></dd>
          <dt>Instructions</dt><dd>${escapeHtml(rx.instructions)}</dd>
        </dl>
      `;
      modalBackdrop.hidden = false;
    });

    if (modalClose && modalBackdrop) {
      modalClose.addEventListener("click", () => {
        modalBackdrop.hidden = true;
      });
      modalBackdrop.addEventListener("click", (event) => {
        if (event.target === modalBackdrop) modalBackdrop.hidden = true;
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        renderPrescriptions(searchInput.value);
      });
    }
  }

  /* =========================================================================
   * 7. PAGE: Doctor Announcements (doctor-announcements.html)
   * ========================================================================= */
  function initAnnouncementsPage() {
    const form = document.getElementById("announcement-form");
    const listEl = document.getElementById("announcement-list");
    if (!form || !listEl) return;

    const categorySelect = document.getElementById("ann-category");
    const titleInput = document.getElementById("ann-title");
    const messageInput = document.getElementById("ann-message");
    const msgCounter = document.getElementById("ann-msg-counter");
    const countBadge = document.getElementById("published-count");
    const formHeading = document.getElementById("new-announcement-title");
    const submitBtn = document.getElementById("ann-submit-btn");
    const cancelEditBtn = document.getElementById("ann-cancel-edit");
    const formStatus = document.getElementById("ann-form-status");

    let editingId = null;

    // Populate categories dynamically from JS
    if (categorySelect && Array.isArray(store.state.announcementCategories)) {
      categorySelect.innerHTML = "";
      store.state.announcementCategories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.value;
        opt.textContent = cat.label;
        categorySelect.appendChild(opt);
      });
    }

    const updateCounter = () => {
      if (!messageInput || !msgCounter) return;
      const max = messageInput.getAttribute("maxlength") || 500;
      msgCounter.textContent = `${messageInput.value.length} / ${max} characters`;
    };

    const resetEditMode = () => {
      editingId = null;
      if (formHeading) formHeading.textContent = "New announcement";
      if (submitBtn) submitBtn.textContent = "Publish announcement";
      if (cancelEditBtn) cancelEditBtn.hidden = true;
    };

    // Published announcements live in the shared list;
    // a doctor only sees and manages their own.
    const myAnnouncements = () =>
      typeof TABIBI_STORE !== "undefined" ? TABIBI_STORE.listMyAnnouncements() : [];

    const renderAnnouncements = () => {
      const items = myAnnouncements();
      if (countBadge) countBadge.textContent = String(items.length);
      listEl.innerHTML = "";

      if (items.length === 0) {
        listEl.innerHTML = `<li class="empty-state"><p class="patient-diagnosis">No announcements published yet. Create one using the form.</p></li>`;
        return;
      }

      items.forEach((ann) => {
        const li = document.createElement("li");
        li.className = "announcement";
        li.dataset.annId = ann.id;
        li.innerHTML = `
          <div class="announcement-head">
            <span class="category-badge ${escapeHtml(ann.category)}">${escapeHtml(ann.categoryLabel)}</span>
            <time datetime="${escapeHtml(ann.isoDate)}">${escapeHtml(formatLocalDate(ann.isoDate) || ann.displayDate)}</time>
          </div>
          <h3 data-i18n-skip>${escapeHtml(ann.title)}</h3>
          <p data-i18n-skip>${escapeHtml(ann.message)}</p>
          <div class="announcement-actions">
            <button type="button" class="btn btn-small btn-edit-ann">Edit</button>
            <button type="button" class="btn-refuse btn-small btn-delete-ann" aria-label="Delete announcement: ${escapeHtml(ann.title)}">Delete</button>
          </div>
        `;
        listEl.appendChild(li);
      });
    };

    renderAnnouncements();
    document.addEventListener("tabibi:language-changed", renderAnnouncements);
    updateCounter();

    if (messageInput) {
      messageInput.addEventListener("input", () => {
        updateCounter();
        setFieldError(messageInput, "err-ann-message", "");
      });
    }
    if (titleInput) {
      titleInput.addEventListener("input", () =>
        setFieldError(titleInput, "err-ann-title", "")
      );
    }
    if (categorySelect) {
      categorySelect.addEventListener("change", () =>
        setFieldError(categorySelect, "err-ann-category", "")
      );
    }

    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", () => {
        form.reset();
        resetEditMode();
        updateCounter();
        hideStatusBanner(formStatus);
      });
    }

    listEl.addEventListener("click", (event) => {
      const editBtn = event.target.closest(".btn-edit-ann");
      const deleteBtn = event.target.closest(".btn-delete-ann");
      const li = event.target.closest("li.announcement");
      if (!li) return;

      const annId = li.dataset.annId;
      const target = myAnnouncements().find((a) => a.id === annId);
      if (!target) return;

      if (deleteBtn) {
        const result = TABIBI_STORE.deleteAnnouncement(annId);
        if (!result.ok) {
          showStatusBanner(formStatus, "Could not delete this announcement.", "error");
          return;
        }
        const removed = result.announcement;
        if (editingId === annId) {
          form.reset();
          resetEditMode();
          updateCounter();
        }
        renderAnnouncements();
        showStatusBanner(
          formStatus,
          `Announcement "${removed.title}" deleted.`,
          "info"
        );
        return;
      }

      if (editBtn) {
        editingId = target.id;
        if (categorySelect) categorySelect.value = target.category;
        if (titleInput) titleInput.value = target.title;
        if (messageInput) messageInput.value = target.message;
        updateCounter();

        if (formHeading) formHeading.textContent = "Edit announcement";
        if (submitBtn) submitBtn.textContent = "Save changes";
        if (cancelEditBtn) cancelEditBtn.hidden = false;
        hideStatusBanner(formStatus);
        titleInput?.focus();
      }
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(formStatus);

      const category = categorySelect?.value || "";
      // Stored in the source language (the option text may be translated).
      const categoryLabel =
        (store.state.announcementCategories || []).find((c) => c.value === category)?.label ||
        "Announcement";
      const title = titleInput?.value.trim() || "";
      const message = messageInput?.value.trim() || "";

      let isValid = true;
      let firstInvalid = null;
      const fail = (el, errId, msg) => {
        setFieldError(el, errId, msg);
        isValid = false;
        if (!firstInvalid && el) firstInvalid = el;
      };

      if (!category) {
        fail(categorySelect, "err-ann-category", "Please select a category.");
      }
      if (title.length < 5 || title.length > 80) {
        fail(
          titleInput,
          "err-ann-title",
          "Title must be between 5 and 80 characters."
        );
      }
      if (message.length < 15 || message.length > 500) {
        fail(
          messageInput,
          "err-ann-message",
          "Message must be between 15 and 500 characters."
        );
      }

      if (!isValid) {
        showStatusBanner(
          formStatus,
          "Please fix the highlighted errors before publishing.",
          "error"
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (editingId) {
        const result = TABIBI_STORE.updateAnnouncement(editingId, {
          category,
          categoryLabel,
          title,
          message,
        });
        if (!result.ok) {
          showStatusBanner(formStatus, "Could not update this announcement.", "error");
          return;
        }
        resetEditMode();
        showStatusBanner(
          formStatus,
          `Announcement "${title}" updated successfully.`,
          "success"
        );
      } else {
        const result = TABIBI_STORE.publishAnnouncement({
          category,
          categoryLabel,
          title,
          message,
        });
        if (!result.ok) {
          showStatusBanner(
            formStatus,
            result.error === "auth"
              ? "Only approved doctors can publish announcements."
              : "Could not publish: browser storage is full.",
            "error"
          );
          return;
        }
        showStatusBanner(
          formStatus,
          `Announcement "${title}" published.`,
          "success"
        );
        pushNotification(
          "Announcement published:",
          title,
          "doctor-announcements.html"
        );
      }

      store.save();
      form.reset();
      updateCounter();
      renderAnnouncements();
    });
  }

  /* =========================================================================
   * 8. PAGE: Doctor Chat (doctor-chat.html)
   * ========================================================================= */
  function initChatPage() {
    const chatForm = document.getElementById("chat-form");
    const messagesList = document.getElementById("chat-messages");
    const convList = document.getElementById("conversation-list");
    if (!chatForm || !messagesList || !convList) return;

    const messageInput = document.getElementById("chat-message");
    const chatError = document.getElementById("err-chat-message");
    const chatTitle = document.getElementById("chat-title");
    const chatSubtitle = document.getElementById("chat-subtitle");
    const chatPhoto = document.getElementById("chat-header-photo");

    let conversations = store.state.conversations || [];
    let activeId = conversations[0]?.id || "";

    const getLastSnippet = (conv) => {
      const msgs = (conv.messages || []).filter((m) => m.text && !m.type);
      return msgs.length ? msgs[msgs.length - 1].text : "";
    };

    const renderConversations = () => {
      convList.innerHTML = "";
      conversations.forEach((conv) => {
        const isCurrent = conv.id === activeId;
        const li = document.createElement("li");
        li.innerHTML = `
          <a href="#" class="conversation" data-conv-id="${conv.id}"${isCurrent ? ' aria-current="true"' : ""}>
            <img src="${escapeHtml(conv.photo)}" alt="" class="patient-photo" />
            <div class="conversation-info">
              <span class="patient-name" data-i18n-skip>${escapeHtml(conv.patientName)}</span>
              <span class="patient-diagnosis" data-i18n-skip>${escapeHtml(getLastSnippet(conv))}</span>
            </div>
          </a>
        `;
        convList.appendChild(li);
      });
    };

    const renderActiveThread = () => {
      const conv = conversations.find((c) => c.id === activeId);
      if (!conv) return;

      if (chatTitle) {
        chatTitle.textContent = conv.patientName;
        chatTitle.setAttribute("data-i18n-skip", "");
      }
      if (chatSubtitle) chatSubtitle.textContent = conv.subtitle;
      if (chatPhoto) {
        chatPhoto.src = conv.photo;
        chatPhoto.alt = conv.patientName;
      }

      messagesList.setAttribute("aria-label", `Messages with ${conv.patientName}`);
      messagesList.innerHTML = "";

      (conv.messages || []).forEach((m) => {
        const li = document.createElement("li");
        if (m.type === "divider") {
          li.className = "day-divider";
          li.innerHTML = `<span>${escapeHtml(m.text)}</span>`;
        } else {
          li.className =
            m.sender === "doctor" ? "message from-doctor" : "message from-patient";
          li.innerHTML = `
            <p data-i18n-skip>${escapeHtml(m.text)}</p>
            <time>${escapeHtml(m.time)}</time>
          `;
        }
        messagesList.appendChild(li);
      });

      messagesList.scrollTop = messagesList.scrollHeight;
    };

    renderConversations();
    renderActiveThread();

    convList.addEventListener("click", (event) => {
      const link = event.target.closest("a.conversation");
      if (!link) return;
      event.preventDefault();
      activeId = link.dataset.convId;
      if (chatError) chatError.textContent = "";
      messageInput?.removeAttribute("aria-invalid");
      renderConversations();
      renderActiveThread();
    });

    if (messageInput) {
      messageInput.addEventListener("input", () => {
        if (chatError) chatError.textContent = "";
        messageInput.removeAttribute("aria-invalid");
      });
    }

    chatForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!messageInput) return;

      const text = messageInput.value.trim();
      if (!text) {
        if (chatError) chatError.textContent = "Please enter a message before sending.";
        messageInput.setAttribute("aria-invalid", "true");
        messageInput.focus();
        return;
      }

      const conv = conversations.find((c) => c.id === activeId);
      if (!conv) return;

      const now = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());

      if (conv.real && conv.patientId) {
        // Real patient: the message goes to the shared conversation.
        const result =
          typeof TABIBI_SYNC !== "undefined"
            ? TABIBI_SYNC.onDoctorSentMessage(conv.patientId, DOCTOR_UID, text, now)
            : { ok: false };
        if (!result.ok) {
          if (chatError) chatError.textContent = "Message could not be sent.";
          return;
        }
        hydrateFromShared();
        conversations = store.state.conversations || [];
      } else {
        conv.messages.push({
          sender: "doctor",
          text,
          time: now,
        });
        store.save();
      }

      messageInput.value = "";
      renderConversations();
      renderActiveThread();
    });

    // New patient messages from another tab
    document.addEventListener("tabibi:appointments-changed", () => {
      conversations = store.state.conversations || [];
      if (!conversations.some((c) => c.id === activeId)) activeId = conversations[0]?.id || "";
      renderConversations();
      renderActiveThread();
    });
  }

  /* =========================================================================
   * 9. PAGE: Doctor Feedback / Reviews (doctor-feedback.html)
   * ========================================================================= */
  function initFeedbackPage() {
    const reviewsListEl = document.getElementById("reviews-list");
    const revData = store.state.reviewsData;
    if (!reviewsListEl || !revData) return;

    const avgEl = document.getElementById("feedback-overall-average");
    const breakdownEl = document.getElementById("feedback-breakdown-list");
    const totalCountEl = document.getElementById("reviews-total-count");
    const prevBtn = document.getElementById("reviews-prev-btn");
    const nextBtn = document.getElementById("reviews-next-btn");
    const pageInfoEl = document.getElementById("reviews-page-info");

    if (avgEl) {
      avgEl.innerHTML = `
        ${escapeHtml(revData.average)} ${starsHtml(revData.average)}
        <span>Based on ${revData.totalCount} verified consultations</span>
      `;
    }

    if (breakdownEl) {
      breakdownEl.innerHTML = revData.breakdown
        .map(
          (b) =>
            `<li><span>${b.stars} ${b.stars === 1 ? "star" : "stars"}</span><progress value="${b.percent}" max="100"></progress></li>`
        )
        .join("");
    }

    if (totalCountEl) {
      totalCountEl.textContent = String(revData.totalCount);
    }

    const pageSize = revData.pageSize || 3;
    const totalPages = Math.max(1, Math.ceil(revData.reviews.length / pageSize));
    let currentPage = 1;

    const renderPage = () => {
      const start = (currentPage - 1) * pageSize;
      const slice = revData.reviews.slice(start, start + pageSize);

      reviewsListEl.innerHTML = slice
        .map((r) => {
          const filled = "&#9733;".repeat(r.rating);
          const empty = "&#9734;".repeat(Math.max(0, 5 - r.rating));
          return `
            <li class="announcement">
              <div class="announcement-head">
                <strong data-i18n-skip>${r.photo ? `<img src="${escapeHtml(r.photo)}" alt="" class="patient-photo review-photo" /> ` : ""}${escapeHtml(r.patientName)}</strong>
                <span class="stars" aria-label="${r.rating} out of 5 stars">${filled}${empty}</span>
              </div>
              ${r.comment ? `<p data-i18n-skip>${escapeHtml(r.comment)}</p>` : `<p class="patient-diagnosis">Rating without a written review.</p>`}
              <span class="field-hint" data-i18n-skip>${escapeHtml(r.date)}</span>
            </li>
          `;
        })
        .join("");

      if (pageInfoEl) {
        pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
      }
      if (prevBtn) prevBtn.disabled = currentPage <= 1;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
    };

    renderPage();

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (currentPage > 1) {
          currentPage--;
          renderPage();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (currentPage < totalPages) {
          currentPage++;
          renderPage();
        }
      });
    }
  }

  /* =========================================================================
   * 10. PAGE: Doctor Profile Management (doctor-profile.html)
   * ========================================================================= */
  function initProfilePage() {
    const profileForm = document.getElementById("profile-form");
    const previewCard = document.querySelector(
      'article[aria-labelledby="preview-title"]'
    );
    if (!profileForm || !previewCard) return;

    const doc = store.state.doctor;

    const photoInput = document.getElementById("pf-photo");
    const nameInput = document.getElementById("pf-name");
    const specialtyInput = document.getElementById("pf-specialty");
    const emailInput = document.getElementById("pf-email");
    const dobInput = document.getElementById("pf-dob");
    const experienceInput = document.getElementById("pf-experience");
    const cityInput = document.getElementById("pf-city");
    const languagesInput = document.getElementById("pf-languages");
    const bioInput = document.getElementById("pf-bio");
    const bioCounter = document.getElementById("bio-counter");
    const formStatus = document.getElementById("profile-form-status");

    const previewPhoto = previewCard.querySelector(".profile-photo");
    const previewName = document.getElementById("preview-name");
    const previewSpecCreds = document.getElementById("preview-specialty-creds");
    const previewEmail = document.getElementById("preview-email");
    const previewDob = document.getElementById("preview-dob");
    const previewExperience = document.getElementById("preview-experience");
    const previewCity = document.getElementById("preview-city");
    const previewLanguages = document.getElementById("preview-languages");
    const previewBio = document.getElementById("preview-bio");

    const formatDobDisplay = (isoDate) => {
      if (!isoDate) return "";
      const parsed = new Date(`${isoDate}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) return isoDate;
      return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(parsed);
    };

    const calculateAge = (isoDate) => {
      const birthDate = new Date(`${isoDate}T00:00:00`);
      if (Number.isNaN(birthDate.getTime())) return null;
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        age--;
      }
      return age;
    };

    const populateFromState = () => {
      if (!doc) return;
      if (nameInput) nameInput.value = doc.name;
      if (specialtyInput) specialtyInput.value = doc.specialty;
      if (emailInput) emailInput.value = doc.email;
      if (dobInput) dobInput.value = doc.dob;
      if (experienceInput) experienceInput.value = doc.experience;
      if (cityInput) cityInput.value = doc.city;
      if (languagesInput) languagesInput.value = doc.languages;
      if (bioInput) bioInput.value = doc.bio;

      if (previewPhoto) {
        previewPhoto.src = doc.photo;
        previewPhoto.alt = doc.name;
      }
      if (previewName) previewName.textContent = doc.name;
      if (previewSpecCreds) {
        previewSpecCreds.textContent = `${doc.specialty} · ${doc.credentials}`;
      }
      if (previewEmail) previewEmail.textContent = doc.email;
      if (previewDob) previewDob.textContent = formatDobDisplay(doc.dob);
      if (previewExperience)
        previewExperience.textContent = `${doc.experience} years`;
      if (previewCity) previewCity.textContent = doc.city;
      if (previewLanguages) previewLanguages.textContent = doc.languages;
      if (previewBio) previewBio.textContent = doc.bio;
    };

    populateFromState();

    [nameInput, specialtyInput].forEach((lockedInput) => {
      if (lockedInput) {
        lockedInput.readOnly = true;
        lockedInput.disabled = true;
      }
    });

    let pendingPhotoSrc = null;

    const updateBioCounter = () => {
      if (!bioInput || !bioCounter) return;
      const max = bioInput.getAttribute("maxlength") || 600;
      bioCounter.textContent = `${bioInput.value.length} / ${max} characters`;
    };

    if (bioInput) {
      updateBioCounter();
      bioInput.addEventListener("input", () => {
        updateBioCounter();
        setFieldError(bioInput, "err-pf-bio", "");
      });
    }

    [
      [emailInput, "err-pf-email"],
      [dobInput, "err-pf-dob"],
      [experienceInput, "err-pf-experience"],
      [cityInput, "err-pf-city"],
      [languagesInput, "err-pf-languages"],
    ].forEach(([input, errorId]) => {
      if (!input) return;
      input.addEventListener("input", () => setFieldError(input, errorId, ""));
      input.addEventListener("change", () => setFieldError(input, errorId, ""));
    });

    if (photoInput) {
      photoInput.addEventListener("change", () => {
        setFieldError(photoInput, "err-pf-photo", "");
        const file = photoInput.files[0];
        if (!file) {
          pendingPhotoSrc = null;
          return;
        }

        const validTypes = ["image/jpeg", "image/png"];
        if (!validTypes.includes(file.type)) {
          setFieldError(
            photoInput,
            "err-pf-photo",
            "Only JPG or PNG images are accepted."
          );
          photoInput.value = "";
          pendingPhotoSrc = null;
          return;
        }

        if (file.size > 2 * 1024 * 1024) {
          setFieldError(
            photoInput,
            "err-pf-photo",
            "Image must be 2 MB or smaller."
          );
          photoInput.value = "";
          pendingPhotoSrc = null;
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          pendingPhotoSrc = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(formStatus);

      const email = emailInput ? emailInput.value.trim() : "";
      const dob = dobInput ? dobInput.value.trim() : "";
      const experience = experienceInput ? experienceInput.value.trim() : "";
      const city = cityInput ? cityInput.value.trim() : "";
      const languages = languagesInput ? languagesInput.value.trim() : "";
      const bio = bioInput ? bioInput.value.trim() : "";

      let isValid = true;
      let firstInvalid = null;

      const fail = (input, errorId, msg) => {
        setFieldError(input, errorId, msg);
        isValid = false;
        if (!firstInvalid && input) firstInvalid = input;
      };

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        fail(
          emailInput,
          "err-pf-email",
          "Please enter a valid email address (e.g. doctor@tabibi.dz)."
        );
      }

      const age = calculateAge(dob);
      if (!dob || age === null) {
        fail(dobInput, "err-pf-dob", "Please select a valid date of birth.");
      } else if (age < 23 || age > 100) {
        fail(
          dobInput,
          "err-pf-dob",
          "Doctor age must be between 23 and 100 years."
        );
      }

      if (
        experience === "" ||
        !/^\d+$/.test(experience) ||
        Number(experience) < 0 ||
        Number(experience) > 70
      ) {
        fail(
          experienceInput,
          "err-pf-experience",
          "Enter a valid number of years between 0 and 70."
        );
      }

      if (city.length < 2) {
        fail(cityInput, "err-pf-city", "Please enter your practice city.");
      }

      if (languages.length < 2) {
        fail(
          languagesInput,
          "err-pf-languages",
          "Please enter at least one spoken language."
        );
      }

      if (bio.length < 20) {
        fail(
          bioInput,
          "err-pf-bio",
          "Biography must be at least 20 characters long."
        );
      }

      if (!isValid) {
        showStatusBanner(
          formStatus,
          "Please fix the highlighted errors before saving your profile.",
          "error"
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const hasChanges =
        email !== doc.email ||
        dob !== doc.dob ||
        experience !== doc.experience ||
        city !== doc.city ||
        languages !== doc.languages ||
        bio !== doc.bio ||
        Boolean(pendingPhotoSrc);

      if (!hasChanges) {
        showStatusBanner(
          formStatus,
          "No changes detected in your profile.",
          "info"
        );
        return;
      }

      if (DOCTOR_UID && typeof TABIBI_AUTH !== "undefined") {
        const owner = TABIBI_AUTH.findUserByEmail(email);
        if (owner && owner.id !== DOCTOR_UID) {
          setFieldError(emailInput, "err-pf-email", "This email is already used by another account.");
          showStatusBanner(
            formStatus,
            "Please fix the highlighted errors before saving your profile.",
            "error"
          );
          emailInput?.focus();
          return;
        }
        TABIBI_AUTH.updateUser(DOCTOR_UID, { email: email.toLowerCase() });
      }

      doc.email = email;
      doc.dob = dob;
      doc.experience = experience;
      doc.city = city;
      doc.languages = languages;
      doc.bio = bio;
      if (pendingPhotoSrc) {
        doc.photo = pendingPhotoSrc;
        pendingPhotoSrc = null;
        if (photoInput) photoInput.value = "";
      }

      store.save();

      // Keep the public directory entry (Find a Doctor) in step.
      if (DOCTOR_UID && typeof TABIBI_STORE !== "undefined") {
        const db = TABIBI_STORE.readDB();
        const entry = db.doctors.find((d) => d.userId === DOCTOR_UID);
        if (entry) {
          entry.avatar = doc.photo;
          entry.fullBio = doc.bio;
          entry.shortBio = doc.bio;
          TABIBI_STORE.writeDB(db);
        }
      }

      populateFromState();
      initSharedDoctorProfile();

      showStatusBanner(
        formStatus,
        "Your profile information has been updated successfully.",
        "success"
      );
    });

    profileForm.addEventListener("reset", () => {
      setTimeout(() => {
        populateFromState();
        pendingPhotoSrc = null;
        updateBioCounter();
        hideStatusBanner(formStatus);
        [
          [emailInput, "err-pf-email"],
          [dobInput, "err-pf-dob"],
          [experienceInput, "err-pf-experience"],
          [cityInput, "err-pf-city"],
          [languagesInput, "err-pf-languages"],
          [bioInput, "err-pf-bio"],
          [photoInput, "err-pf-photo"],
        ].forEach(([input, errorId]) => setFieldError(input, errorId, ""));
      }, 0);
    });

    // Dynamic Work Showcase Management
    const manageList = document.getElementById("manage-showcase-list");
    const previewList = document.getElementById("preview-showcase-list");
    const countBadge = document.getElementById("showcase-count");
    const showcaseForm = document.getElementById("showcase-form");
    const titleInput = document.getElementById("sh-title");
    const detailInput = document.getElementById("sh-detail");
    const showcaseStatus = document.getElementById("showcase-form-status");

    if (!manageList || !showcaseForm || !titleInput) return;

    const renderShowcase = () => {
      const items = doc.showcase || [];
      if (countBadge) countBadge.textContent = String(items.length);

      manageList.innerHTML = "";
      if (items.length === 0) {
        manageList.innerHTML = `<li class="empty-state"><span class="patient-diagnosis">No work showcase items added yet.</span></li>`;
      } else {
        items.forEach((item) => {
          const li = document.createElement("li");
          li.dataset.shId = item.id;
          li.innerHTML = `
            <span>
              <strong>${escapeHtml(item.title)}</strong><br />
              <span class="patient-diagnosis">${escapeHtml(item.detail)}</span>
            </span>
            <button type="button" class="btn-refuse btn-small" aria-label="Remove ${escapeHtml(item.title)}">Remove</button>
          `;
          manageList.appendChild(li);
        });
      }

      if (previewList) {
        previewList.innerHTML = "";
        if (items.length === 0) {
          previewList.innerHTML = `<li><span class="patient-diagnosis">No showcase items listed.</span></li>`;
        } else {
          items.forEach((item) => {
            const li = document.createElement("li");
            li.innerHTML = `
              <span><strong>${escapeHtml(item.title)}</strong></span>
              <span class="patient-diagnosis">${escapeHtml(item.detail)}</span>
            `;
            previewList.appendChild(li);
          });
        }
      }
    };

    renderShowcase();

    titleInput.addEventListener("input", () =>
      setFieldError(titleInput, "err-sh-title", "")
    );
    if (detailInput) {
      detailInput.addEventListener("input", () =>
        setFieldError(detailInput, "err-sh-detail", "")
      );
    }

    manageList.addEventListener("click", (event) => {
      const removeBtn = event.target.closest(".btn-refuse");
      if (!removeBtn) return;
      const li = removeBtn.closest("li");
      if (!li) return;

      const idx = doc.showcase.findIndex((s) => s.id === li.dataset.shId);
      if (idx !== -1) {
        doc.showcase.splice(idx, 1);
        store.save();
        renderShowcase();
      }
    });

    showcaseForm.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(showcaseStatus);
      setFieldError(titleInput, "err-sh-title", "");
      setFieldError(detailInput, "err-sh-detail", "");

      const title = titleInput.value.trim();
      const detail = detailInput ? detailInput.value.trim() : "";

      let isValid = true;
      if (title.length < 3) {
        setFieldError(
          titleInput,
          "err-sh-title",
          "Please enter a showcase title (at least 3 characters)."
        );
        titleInput.focus();
        isValid = false;
      }
      if (detail.length < 3) {
        setFieldError(
          detailInput,
          "err-sh-detail",
          "Please enter institution and year (at least 3 characters)."
        );
        if (isValid && detailInput) detailInput.focus();
        isValid = false;
      }
      if (!isValid) return;

      const exists = doc.showcase.some(
        (s) => s.title.toLowerCase() === title.toLowerCase()
      );
      if (exists) {
        setFieldError(
          titleInput,
          "err-sh-title",
          "This item is already in your showcase."
        );
        titleInput.focus();
        return;
      }

      doc.showcase.push({
        id: `sh-${Date.now()}`,
        title,
        detail,
      });
      store.save();
      showcaseForm.reset();
      renderShowcase();
      showStatusBanner(
        showcaseStatus,
        `"${title}" added to your showcase.`,
        "success"
      );
    });
  }

  /* =========================================================================
   * 11. PAGE: Change Password (doctor-profile.html)
   * ========================================================================= */
  function initPasswordChange() {
    const passwordForm = document.getElementById("password-form");
    if (!passwordForm) return;

    const currentInput = document.getElementById("pf-current-password");
    const newInput = document.getElementById("pf-new-password");
    const confirmInput = document.getElementById("pf-confirm-password");
    const strengthBar = document.getElementById("password-strength-bar");
    const strengthLabel = document.getElementById("password-strength-label");
    const rulesList = document.getElementById("password-rules");
    const passwordStatus = document.getElementById("password-form-status");

    passwordForm.querySelectorAll(".password-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-target");
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;

        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        btn.textContent = isHidden ? "Hide" : "Show";
        btn.setAttribute(
          "aria-label",
          isHidden ? "Hide password" : "Show password"
        );
      });
    });

    const evaluatePassword = (value) => {
      const checks = {
        length: value.length >= 8,
        case: /[a-z]/.test(value) && /[A-Z]/.test(value),
        number: /\d/.test(value),
        special: /[^A-Za-z0-9]/.test(value),
      };
      const score = Object.values(checks).filter(Boolean).length;
      return { checks, score };
    };

    const updateStrengthUI = () => {
      if (!newInput) return;
      const val = newInput.value;
      const { checks, score } = evaluatePassword(val);

      if (rulesList) {
        Object.entries(checks).forEach(([ruleKey, met]) => {
          const item = rulesList.querySelector(`[data-rule="${ruleKey}"]`);
          if (item) item.classList.toggle("met", met);
        });
      }

      if (!strengthBar || !strengthLabel) return;

      if (!val) {
        strengthBar.style.width = "0%";
        strengthLabel.textContent = "Password strength: Not entered";
        return;
      }

      const levels = [
        { width: "25%", color: "#b3392f", text: "Weak" },
        { width: "50%", color: "#b77b18", text: "Fair" },
        { width: "75%", color: "#147d80", text: "Good" },
        { width: "100%", color: "#2a7f5b", text: "Strong" },
      ];
      const level = levels[Math.max(0, score - 1)];
      strengthBar.style.width = level.width;
      strengthBar.style.backgroundColor = level.color;
      strengthLabel.textContent = `Password strength: ${level.text}`;
    };

    if (newInput) {
      newInput.addEventListener("input", () => {
        updateStrengthUI();
        setFieldError(newInput, "err-pf-new-password", "");
      });
    }

    if (currentInput) {
      currentInput.addEventListener("input", () =>
        setFieldError(currentInput, "err-pf-current-password", "")
      );
    }

    if (confirmInput) {
      confirmInput.addEventListener("input", () =>
        setFieldError(confirmInput, "err-pf-confirm-password", "")
      );
    }

    passwordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(passwordStatus);

      const currentVal = currentInput ? currentInput.value : "";
      const newVal = newInput ? newInput.value : "";
      const confirmVal = confirmInput ? confirmInput.value : "";
      const { score } = evaluatePassword(newVal);

      let isValid = true;
      let firstInvalid = null;

      const fail = (input, errorId, msg) => {
        setFieldError(input, errorId, msg);
        isValid = false;
        if (!firstInvalid && input) firstInvalid = input;
      };

      if (!currentVal) {
        fail(
          currentInput,
          "err-pf-current-password",
          "Please enter your current password."
        );
      }

      if (score < 4) {
        fail(
          newInput,
          "err-pf-new-password",
          "New password must meet all 4 security requirements below."
        );
      } else if (currentVal && newVal === currentVal) {
        fail(
          newInput,
          "err-pf-new-password",
          "New password must be different from your current password."
        );
      }

      if (!confirmVal || confirmVal !== newVal) {
        fail(
          confirmInput,
          "err-pf-confirm-password",
          "Passwords do not match."
        );
      }

      if (!isValid) {
        showStatusBanner(
          passwordStatus,
          "Please correct the password errors above.",
          "error"
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const account =
        DOCTOR_UID && typeof TABIBI_AUTH !== "undefined"
          ? TABIBI_AUTH.findUserById(DOCTOR_UID)
          : null;
      if (!account) {
        showStatusBanner(passwordStatus, "Your session has expired. Please sign in again.", "error");
        return;
      }
      TABIBI_AUTH.verifyPassword(account, currentVal).then(async (ok) => {
        if (!ok) {
          setFieldError(currentInput, "err-pf-current-password", "Current password is incorrect.");
          showStatusBanner(passwordStatus, "Please correct the password errors above.", "error");
          currentInput?.focus();
          return;
        }
        await TABIBI_AUTH.setPassword(account, newVal);
        TABIBI_AUTH.saveUser(account);
        finishPasswordChange();
      });
    });

    const finishPasswordChange = () => {
      passwordForm.reset();
      updateStrengthUI();
      showStatusBanner(
        passwordStatus,
        "Your password has been updated successfully.",
        "success"
      );
      pushNotification(
        "Security alert:",
        "Your account password was changed.",
        "doctor-profile.html"
      );
    };

    passwordForm.addEventListener("reset", () => {
      setTimeout(() => {
        updateStrengthUI();
        hideStatusBanner(passwordStatus);
        [
          [currentInput, "err-pf-current-password"],
          [newInput, "err-pf-new-password"],
          [confirmInput, "err-pf-confirm-password"],
        ].forEach(([input, errorId]) => setFieldError(input, errorId, ""));
      }, 0);
    });
  }

  /* =========================================================================
   * 12. PAGE: Waiting for Approval (doctor-waiting.html)
   * ========================================================================= */
  function initWaitingPage() {
    const docsSection = document.querySelector(
      'section[aria-labelledby="docs-title"]'
    );
    if (!docsSection) return;

    const verif = store.state.verification;
    const badgeEl = document.getElementById("verification-badge");
    const descEl = document.getElementById("verification-description");
    const stepsEl = document.getElementById("verification-steps");

    const tableBody = document.getElementById("docs-tbody");
    const countBadge = document.getElementById("docs-count");
    const form = document.getElementById("upload-doc-form");
    const typeSelect = document.getElementById("doc-type");
    const fileInput = document.getElementById("doc-file");
    const formStatus = document.getElementById("doc-form-status");

    if (verif) {
      if (badgeEl) {
        badgeEl.textContent = verif.badgeText;
        badgeEl.className = `status-badge ${verif.badgeClass}`;
      }
      if (descEl) descEl.textContent = verif.description;
      if (stepsEl) {
        stepsEl.innerHTML = verif.steps
          .map(
            (st) =>
              `<li${st.state ? ` class="${st.state}"` : ""}>${escapeHtml(st.label)}</li>`
          )
          .join("");
      }
      if (typeSelect && Array.isArray(verif.documentTypes)) {
        typeSelect.innerHTML = `<option value="">Select document type...</option>`;
        verif.documentTypes.forEach((dt) => {
          const opt = document.createElement("option");
          opt.value = dt.value;
          opt.textContent = dt.label;
          typeSelect.appendChild(opt);
        });
      }
    }

    if (!tableBody || !form || !typeSelect || !fileInput) return;

    const renderDocuments = () => {
      const docs = verif?.documents || [];
      if (countBadge) countBadge.textContent = String(docs.length);
      tableBody.innerHTML = "";

      if (docs.length === 0) {
        tableBody.innerHTML = `<tr class="empty-row"><td colspan="4"><span class="patient-diagnosis">No documents uploaded yet. Please upload your verification files below.</span></td></tr>`;
        return;
      }

      docs.forEach((d) => {
        const tr = document.createElement("tr");
        tr.dataset.docId = d.id;
        tr.innerHTML = `
          <td><span class="patient-name">${escapeHtml(d.typeLabel)}</span></td>
          <td><a href="${escapeHtml(d.url || "#")}" class="see-all"${d.url && d.url !== "#" ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(d.fileName)}</a></td>
          <td>${escapeHtml(d.uploadedOn)}</td>
          <td class="row-actions">
            <button type="button" class="btn-refuse btn-small" aria-label="Remove ${escapeHtml(d.typeLabel)}">Remove</button>
          </td>
        `;
        tableBody.appendChild(tr);
      });
    };

    renderDocuments();

    tableBody.addEventListener("click", (event) => {
      const removeBtn = event.target.closest(".btn-refuse");
      if (removeBtn) {
        const row = removeBtn.closest("tr");
        if (!row) return;
        const idx = verif.documents.findIndex((d) => d.id === row.dataset.docId);
        if (idx !== -1) {
          verif.documents.splice(idx, 1);
          store.save();
          renderDocuments();
          showStatusBanner(formStatus, "Document removed.", "info");
        }
        return;
      }

      const fileLink = event.target.closest("a.see-all");
      if (fileLink && fileLink.getAttribute("href") === "#") {
        event.preventDefault();
        showStatusBanner(
          formStatus,
          `Document "${fileLink.textContent}" is verified on file.`,
          "info"
        );
      }
    });

    typeSelect.addEventListener("change", () =>
      setFieldError(typeSelect, "err-doc-type", "")
    );
    fileInput.addEventListener("change", () =>
      setFieldError(fileInput, "err-doc-file", "")
    );

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(formStatus);

      const selectedOption = typeSelect.options[typeSelect.selectedIndex];
      const docTypeLabel = selectedOption
        ? selectedOption.textContent.trim()
        : "";
      const file = fileInput.files[0];

      let isValid = true;
      let firstInvalid = null;
      const fail = (el, errId, msg) => {
        setFieldError(el, errId, msg);
        isValid = false;
        if (!firstInvalid && el) firstInvalid = el;
      };

      if (!typeSelect.value) {
        fail(typeSelect, "err-doc-type", "Please choose a document type.");
      }

      if (!file) {
        fail(fileInput, "err-doc-file", "Please select a file to upload.");
      } else {
        const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.type)) {
          fail(
            fileInput,
            "err-doc-file",
            "Only PDF, JPG, or PNG files are allowed."
          );
        } else if (file.size > 5 * 1024 * 1024) {
          fail(
            fileInput,
            "err-doc-file",
            "File size must be 5 MB or smaller."
          );
        }
      }

      if (!isValid) {
        showStatusBanner(
          formStatus,
          "Please fix the highlighted errors before uploading.",
          "error"
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const formattedDate = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());

      verif.documents.push({
        id: `doc-${Date.now()}`,
        typeLabel: docTypeLabel,
        fileName: file.name,
        uploadedOn: formattedDate,
        url: objectUrl,
      });

      store.save();
      form.reset();
      renderDocuments();
      showStatusBanner(
        formStatus,
        `"${file.name}" uploaded successfully.`,
        "success"
      );
    });
  }

  /* =========================================================================
   * HELPERS: Security Escaping, Field Errors & Status Banners
   * ========================================================================= */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatLocalDate(iso) {
    const d = parseLocalDate(iso);
    if (!d) return "";
    return new Intl.DateTimeFormat(uiLocale(), { day: "numeric", month: "long", year: "numeric" }).format(d);
  }

  function uiLocale() {
    return window.TABIBI_I18N ? window.TABIBI_I18N.locale() : "en-GB";
  }

  function starsHtml(average) {
    const n = Math.max(0, Math.min(5, Math.round(Number(average) || 0)));
    return `<span class="stars" aria-label="${n} out of 5 stars">${"&#9733;".repeat(n)}${"&#9734;".repeat(5 - n)}</span>`;
  }

  function setFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message;
    if (inputEl) {
      if (message) {
        inputEl.setAttribute("aria-invalid", "true");
      } else {
        inputEl.removeAttribute("aria-invalid");
      }
    }
  }

  function showStatusBanner(el, message, type = "success") {
    if (!el) return;
    el.textContent = message;
    el.className = `form-status ${type}`;
    el.hidden = false;
  }

  function hideStatusBanner(el) {
    if (!el) return;
    el.textContent = "";
    el.hidden = true;
  }
  /* =========================================================================
   * ADDED: Appointment date helpers, calendar sync & Reschedule dialog
   * ========================================================================= */
  const MONTH_LOOKUP = {
    january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4,
    apr: 4, may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
    september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11,
    nov: 11, december: 12, dec: 12,
  };

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function localIso(dateObj) {
    return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
  }

  function formatLongDate(iso) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(`${iso}T00:00:00`));
  }

  function formatTimeLike(hhmm, sample) {
    if (/\b(am|pm)\b/i.test(String(sample || ""))) {
      const [h, m] = hhmm.split(":").map(Number);
      const suffix = h >= 12 ? "PM" : "AM";
      return `${h % 12 || 12}:${pad2(m)} ${suffix}`;
    }
    return hhmm;
  }

  function nearestYearIso(day, month) {
    const now = new Date();
    let best = null;
    [-1, 0, 1].forEach((delta) => {
      const d = new Date(now.getFullYear() + delta, month - 1, day);
      if (d.getMonth() !== month - 1) return;
      const dist = Math.abs(d.getTime() - now.getTime());
      if (!best || dist < best.dist) best = { d, dist };
    });
    return best ? localIso(best.d) : "";
  }

  // Reads "15 March 2026, 10:30", "2026-03-15, 10:30 AM", "March 15, 2026 ...",
  // "Mon 24 Nov, 09:00" (no year), "Today, 10:00", "Tomorrow, 2:00 PM", "Monday 10:00"
  function parseApptDateTime(entry) {
    if (!entry) return null;
    const text = String(entry.dateTime || "");
    let iso = /^\d{4}-\d{2}-\d{2}$/.test(entry.isoDate || "") ? entry.isoDate : "";
    if (!iso) {
      let m;
      if ((m = text.match(/(\d{4})-(\d{2})-(\d{2})/))) {
        iso = `${m[1]}-${m[2]}-${m[3]}`;
      } else if (
        (m = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{4})/)) &&
        MONTH_LOOKUP[m[2].toLowerCase()]
      ) {
        iso = `${m[3]}-${pad2(MONTH_LOOKUP[m[2].toLowerCase()])}-${pad2(m[1])}`;
      } else if (
        (m = text.match(/([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/)) &&
        MONTH_LOOKUP[m[1].toLowerCase()]
      ) {
        iso = `${m[3]}-${pad2(MONTH_LOOKUP[m[1].toLowerCase()])}-${pad2(m[2])}`;
      } else if ((m = text.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/))) {
        iso = `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`;
      } else if (/today/i.test(text)) {
        iso = localIso(new Date());
      } else if (/tomorrow/i.test(text)) {
        const t = new Date();
        t.setDate(t.getDate() + 1);
        iso = localIso(t);
      } else if (
        (m = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\b/)) &&
        MONTH_LOOKUP[m[2].toLowerCase()]
      ) {
        iso = nearestYearIso(Number(m[1]), MONTH_LOOKUP[m[2].toLowerCase()]);
      } else if (
        (m = text.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/)) &&
        MONTH_LOOKUP[m[1].toLowerCase()]
      ) {
        iso = nearestYearIso(Number(m[2]), MONTH_LOOKUP[m[1].toLowerCase()]);
      } else if ((m = text.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i))) {
        const names = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
        const target = names.indexOf(m[1].toLowerCase());
        const t = new Date();
        t.setDate(t.getDate() + ((target - t.getDay() + 7) % 7));
        iso = localIso(t);
      }
    }
    if (!iso) return null;

    let minutes = null;
    const src = String(entry.time || text);
    const tm = src.match(/(\d{1,2}):(\d{2})\s*([ap])\.?m\.?/i) || src.match(/(\d{1,2}):(\d{2})/);
    if (tm) {
      let h = parseInt(tm[1], 10);
      const mi = parseInt(tm[2], 10);
      if (tm[3]) {
        const pm = tm[3].toLowerCase() === "p";
        if (pm && h < 12) h += 12;
        if (!pm && h === 12) h = 0;
      }
      minutes = h * 60 + mi;
    }
    return { iso, minutes };
  }

  // Makes every date-dependent piece follow the real date and the real
  // appointments instead of the fixed demo values: calendar week, dashboard
  // mini calendar, today's schedule, today's count and the next patient.
  function syncDynamicDates() {
    const now = new Date();
    const todayIso = localIso(now);

    const cal = store.state.calendar;
    if (cal) {
      // Weeks run Saturday -> Friday (Algeria). baseMonday keeps its old
      // name but holds the Saturday that starts the current week.
      const saturday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 1) % 7));
      cal.baseMonday = localIso(saturday);
      cal.dayNames = WEEK_DAY_NAMES.slice();
      cal.workingHours = normalizeWorkingHours(cal.workingHours);
    }

    if (!store.state.miniCalendar) store.state.miniCalendar = {};
    store.state.miniCalendar.year = now.getFullYear();
    store.state.miniCalendar.monthIndex = now.getMonth();
    store.state.miniCalendar.todayDay = now.getDate();

    const dated = (store.state.upcomingAppointments || [])
      .map((a) => ({ a, p: parseApptDateTime(a) }))
      .filter((x) => x.p && x.p.minutes !== null);

    if (dated.length === 0) {
      store.state.todaySchedule = [];
      store.state.nextPatient = null;
      if (store.state.dashboardStats) {
        store.state.dashboardStats.todayAppointments = 0;
        store.state.dashboardStats.todayNote = "No appointments today";
      }
    }

    if (dated.length > 0) {
      const dur = (cal && parseInt(cal.slotDuration, 10)) || 30;
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const hhmm = (m) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;

      const today = dated
        .filter((x) => x.p.iso === todayIso)
        .sort((x, y) => x.p.minutes - y.p.minutes);
      store.state.todaySchedule = today.map((x) => ({
        photo: x.a.photo,
        name: x.a.patientName,
        time: formatTimeLike(hhmm(x.p.minutes), x.a.dateTime),
        ongoing: nowMin >= x.p.minutes && nowMin < x.p.minutes + dur,
      }));
      if (store.state.dashboardStats) {
        store.state.dashboardStats.todayAppointments = today.length;
        const remaining = today.filter((x) => x.p.minutes + dur > nowMin).length;
        store.state.dashboardStats.todayNote =
          today.length === 0 ? "No appointments today" : `${remaining} remaining today`;
      }

      const future = dated
        .filter((x) => new Date(`${x.p.iso}T${hhmm(x.p.minutes)}`).getTime() >= now.getTime())
        .sort(
          (x, y) =>
            new Date(`${x.p.iso}T${hhmm(x.p.minutes)}`) -
            new Date(`${y.p.iso}T${hhmm(y.p.minutes)}`),
        );
      if (future.length === 0) {
        store.state.nextPatient = null;
      } else {
        const nx = future[0];
        const old = store.state.nextPatient || {};
        const timeText =
          nx.p.iso === todayIso
            ? formatTimeLike(hhmm(nx.p.minutes), old.time || nx.a.dateTime)
            : nx.a.dateTime;
        const visitNames = { followup: "Follow-up", returning: "Returning patient", new: "New patient" };
        store.state.nextPatient =
          old.name === nx.a.patientName
            ? { ...old, photo: nx.a.photo || old.photo, diagnosis: nx.a.reason, time: timeText }
            : {
                ...old,
                name: nx.a.patientName,
                photo: nx.a.photo,
                diagnosis: nx.a.reason,
                time: timeText,
                ageGender: "—",
                visitType: visitNames[nx.a.visitCategory] || "New patient",
              };
      }
    }
    store.save();
  }

  /* ---------- working days (Saturday-first week, Friday off) ---------- */
  const WEEK_DAY_NAMES = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  // normalizeWorkingHours() lives in storage.js (shared with patient booking)

  // Working-hours entry of a calendar column (0 = first day of the week)
  function workingHoursForColumn(cal, dayIdx) {
    const key = String((cal.dayNames || WEEK_DAY_NAMES)[dayIdx] || "").slice(0, 3).toLowerCase();
    return (cal.workingHours || []).find((c) => String(c.day || "").slice(0, 3).toLowerCase() === key) || null;
  }

  // Which calendar cell (week offset, day index, hour row) a date falls in
  function calendarCellFor(iso, minutes) {
    const cal = store.state.calendar;
    if (!cal || !cal.baseMonday || !iso) return null;
    const [by, bm, bd] = cal.baseMonday.split("-").map(Number);
    const [y, m, d] = iso.split("-").map(Number);
    const diff = Math.round(
      (Date.UTC(y, m - 1, d) - Date.UTC(by, bm - 1, bd)) / 86400000,
    );
    return {
      week: Math.floor(diff / 7),
      day: ((diff % 7) + 7) % 7,
      hour: `${pad2(Math.floor((minutes || 0) / 60))}:00`,
    };
  }

  // Remove the calendar events of a refused / cancelled / moved appointment
  function removeCalendarEventsFor(entry) {
    const cal = store.state.calendar;
    if (!entry || !cal || !cal.weeks) return;
    const name = String(entry.patientName || "").toLowerCase();
    if (!name) return;

    const dropSlot = (wk, hour, day) => {
      delete cal.weeks[wk][hour][day];
      if (Object.keys(cal.weeks[wk][hour]).length === 0) {
        delete cal.weeks[wk][hour];
      }
    };

    // 1) the exact cell of this appointment
    const p = parseApptDateTime(entry);
    const cell = p && p.minutes !== null ? calendarCellFor(p.iso, p.minutes) : null;
    let removed = false;
    if (cell && cal.weeks[String(cell.week)]) {
      const row = cal.weeks[String(cell.week)][cell.hour];
      const slot = row && row[cell.day];
      if (slot && slot.type === "event" && String(slot.name).toLowerCase() === name) {
        dropSlot(String(cell.week), cell.hour, cell.day);
        removed = true;
      }
    }

    // 2) otherwise drop leftover demo events of this patient, unless the
    //    patient still has another upcoming appointment
    if (!removed) {
      const stillHasOne = (store.state.upcomingAppointments || []).some(
        (a) => a.id !== entry.id && String(a.patientName || "").toLowerCase() === name,
      );
      if (!stillHasOne) {
        Object.keys(cal.weeks).forEach((wk) => {
          Object.keys(cal.weeks[wk] || {}).forEach((hour) => {
            Object.keys(cal.weeks[wk][hour] || {}).forEach((day) => {
              const slot = cal.weeks[wk][hour][day];
              if (slot && slot.type === "event" && String(slot.name).toLowerCase() === name) {
                dropSlot(wk, hour, day);
              }
            });
          });
        });
      }
    }
  }

  function openRescheduleDialog(preselectId) {
    const old = document.getElementById("reschedule-overlay");
    if (old) old.remove();

    const upcoming = store.state.upcomingAppointments || [];
    const overlay = document.createElement("div");
    overlay.id = "reschedule-overlay";
    overlay.setAttribute(
      "style",
      "position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);padding:1rem;",
    );
    const fieldStyle =
      "display:block;width:100%;margin-top:.25rem;padding:.5rem;box-sizing:border-box;";
    overlay.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="reschedule-title"
           style="background:var(--color-surface,#fff);color:inherit;border-radius:12px;padding:1.25rem;width:100%;max-width:420px;box-shadow:0 10px 40px rgba(0,0,0,.25);">
        <h2 id="reschedule-title" style="margin-top:0">Reschedule appointment</h2>
        <form id="reschedule-form" novalidate>
          <p><label>Patient
            <select id="reschedule-select" style="${fieldStyle}">
              ${upcoming.length === 0 ? `<option value="">No upcoming appointments</option>` : `<option value="">Select an appointment...</option>`}
              ${upcoming.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.patientName)} — ${escapeHtml(a.dateTime)}</option>`).join("")}
            </select></label></p>
          <p><label>New date
            <input type="date" id="reschedule-date" min="${localIso(new Date())}" style="${fieldStyle}" /></label></p>
          <p><label>New time
            <input type="time" id="reschedule-time" style="${fieldStyle}" /></label></p>
          <p id="reschedule-status" class="form-status" role="status" hidden></p>
          <div style="display:flex;gap:.5rem;justify-content:flex-end">
            <button type="button" class="btn" id="reschedule-close">Close</button>
            <button type="submit" class="btn">Save</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(overlay);

    const select = overlay.querySelector("#reschedule-select");
    const dateInput = overlay.querySelector("#reschedule-date");
    const timeInput = overlay.querySelector("#reschedule-time");
    const status = overlay.querySelector("#reschedule-status");
    const form = overlay.querySelector("#reschedule-form");

    const close = () => {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#reschedule-close").addEventListener("click", close);

    const prefill = () => {
      const app = upcoming.find((a) => a.id === select.value);
      const p = app ? parseApptDateTime(app) : null;
      dateInput.value = p ? p.iso : "";
      timeInput.value =
        p && p.minutes !== null
          ? `${pad2(Math.floor(p.minutes / 60))}:${pad2(p.minutes % 60)}`
          : "";
      hideStatusBanner(status);
    };
    select.addEventListener("change", prefill);
    if (preselectId && upcoming.some((a) => a.id === preselectId)) {
      select.value = preselectId;
    }
    prefill();
    select.focus();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      hideStatusBanner(status);

      const app = upcoming.find((a) => a.id === select.value);
      const iso = dateInput.value;
      const time = timeInput.value;
      const fail = (msg) => showStatusBanner(status, msg, "error");

      if (!app) return fail("Please select an appointment.");
      if (!iso) return fail("Please choose a new date.");
      if (!time) return fail("Please choose a new time.");

      const newMinutes = parseInt(time.slice(0, 2), 10) * 60 + parseInt(time.slice(3, 5), 10);
      if (new Date(`${iso}T${time}`).getTime() <= Date.now()) {
        return fail("The new date and time must be in the future.");
      }

      const cal = store.state.calendar || {};
      const dur = parseInt(cal.slotDuration, 10) || 30;
      const cell = calendarCellFor(iso, newMinutes);
      const cfg = cell && Array.isArray(cal.workingHours) ? workingHoursForColumn(cal, cell.day) : null;
      if (cfg) {
        const [sh, sm] = String(cfg.start || "00:00").split(":").map(Number);
        const [eh, em] = String(cfg.end || "23:59").split(":").map(Number);
        if (!cfg.enabled) {
          return fail("You are not working on that day. Choose another date.");
        }
        if (newMinutes < sh * 60 + sm || newMinutes >= eh * 60 + em) {
          return fail(`That time is outside your working hours (${cfg.start} – ${cfg.end}).`);
        }
      }

      const blocked = (cal.blockedSlots || []).find((blk) => {
        const bIso = blk.isoDate || (parseApptDateTime({ dateTime: blk.date }) || {}).iso;
        if (bIso !== iso) return false;
        const [bf, bfm] = String(blk.from).split(":").map(Number);
        const [bt, btm] = String(blk.to).split(":").map(Number);
        return bf * 60 + bfm < newMinutes + dur && bt * 60 + btm > newMinutes;
      });
      if (blocked) {
        return fail(`That time is blocked (${blocked.reason}).`);
      }

      const clash = upcoming.find((other) => {
        if (other.id === app.id) return false;
        const op = parseApptDateTime(other);
        return (
          op && op.minutes !== null && op.iso === iso &&
          Math.abs(op.minutes - newMinutes) < dur
        );
      });
      if (clash) {
        return fail(`That slot is already taken by ${clash.patientName}.`);
      }

      // Real booking: the shared appointment moves and the patient is told.
      if (app.sharedAppointmentId) {
        const result =
          typeof TABIBI_SYNC !== "undefined"
            ? TABIBI_SYNC.onDoctorRescheduledAppointment(app.sharedAppointmentId, iso, time, DOCTOR_UID)
            : { ok: false };
        if (!result.ok) {
          return fail(
            result.error === "taken"
              ? "That slot is already booked (by you or this patient). Choose another time."
              : "Could not reschedule this appointment.",
          );
        }
        hydrateFromShared();
        pushNotification(
          "Appointment rescheduled:",
          `${app.patientName} · ${formatLongDate(iso)}, ${time}`,
          "doctor-appointments.html",
        );
        syncDynamicDates();
        store.save();
        document.dispatchEvent(new CustomEvent("tabibi:appointments-changed"));
        close();
        return;
      }

      // remove the old calendar event, then update the appointment
      removeCalendarEventsFor({ ...app });
      const oldDateTime = app.dateTime;
      const useIso = /\d{4}-\d{2}-\d{2}/.test(String(oldDateTime || ""));
      const timeText = formatTimeLike(time, oldDateTime);
      app.dateTime = `${useIso ? iso : formatLongDate(iso)}, ${timeText}`;
      app.isoDate = iso;
      app.time = time;

      // dashboard widgets
      const np = store.state.nextPatient;
      if (np && np.name === app.patientName) {
        np.time = formatTimeLike(time, np.time);
      }
      if (iso !== localIso(new Date()) && Array.isArray(store.state.todaySchedule)) {
        const before = store.state.todaySchedule.length;
        store.state.todaySchedule = store.state.todaySchedule.filter(
          (r) => r.name !== app.patientName,
        );
        const s = store.state.dashboardStats;
        if (s && store.state.todaySchedule.length < before && Number(s.todayAppointments) > 0) {
          s.todayAppointments = Number(s.todayAppointments) - 1;
        }
      }

      pushNotification(
        "Appointment rescheduled:",
        `${app.patientName} · ${app.dateTime}`,
        "doctor-appointments.html",
      );
      store.save();
      document.dispatchEvent(new CustomEvent("tabibi:appointments-changed"));
      close();
    });
  }


  /* =========================================================================
   * SHARED DATA: this doctor's real appointments, patients, conversations
   * and reviews come from the shared database (filtered by this doctor's
   * directory ID). Demo entries without a shared ID are left untouched.
   * ========================================================================= */
  function myDirectoryEntry() {
    return DOCTOR_UID && typeof TABIBI_STORE !== "undefined"
      ? TABIBI_STORE.getDirectoryDoctorForUser(DOCTOR_UID)
      : null;
  }

  function hydrateFromShared() {
    if (!DOCTOR_UID || typeof TABIBI_STORE === "undefined") return;
    const st = store.state;

    // Announcements kept in an older portal move to the shared list once.
    if (!st.announcementsShared) {
      TABIBI_STORE.importDoctorAnnouncements(DOCTOR_UID, st.announcements || []);
      st.announcementsShared = true;
    }

    const dir = myDirectoryEntry();
    if (!dir) {
      store.save();
      return;
    }

    const db = TABIBI_STORE.readDB();
    const patientOf = (pid) => db.patients[pid] || null;
    const nameOf = (pid) => {
      const p = patientOf(pid);
      return p ? `${p.firstName || ""} ${p.lastName || ""}`.trim() || "Patient" : "Patient";
    };
    const photoOf = (pid) => {
      const p = patientOf(pid);
      return (p && p.avatar) || DEFAULT_AVATAR;
    };
    const byTime = (x, y) => `${x.date} ${x.time}`.localeCompare(`${y.date} ${y.time}`);

    const mine = db.appointments.filter((a) => a.doctorId === dir.id);
    const entry = (a) => ({
      id: `sh-${a.id}`,
      sharedAppointmentId: a.id,
      patientId: a.patientId,
      patientName: nameOf(a.patientId),
      photo: photoOf(a.patientId),
      reason: a.reason || "Consultation",
      visitCategory: a.visitType === "follow-up" ? "followup" : "new",
      dateTime: `${formatLongDate(a.date)}, ${a.time}`,
      isoDate: a.date,
      time: a.time,
      status: a.status === "confirmed" ? "Confirmed" : "Pending",
    });

    st.appointmentRequests = (st.appointmentRequests || [])
      .filter((r) => !r.sharedAppointmentId)
      .concat(mine.filter((a) => a.status === "pending").sort(byTime).map(entry));
    st.upcomingAppointments = (st.upcomingAppointments || [])
      .filter((r) => !r.sharedAppointmentId)
      .concat(mine.filter((a) => a.status === "confirmed").sort(byTime).map(entry));

    // Patients this doctor is allowed to see: those with an appointment or a
    // conversation with them.
    const convs = db.conversations.filter((c) => c.doctorId === dir.id);
    const realIds = Array.from(
      new Set(mine.map((a) => a.patientId).concat(convs.map((c) => c.patientId))),
    ).filter(Boolean);

    st.patients = (st.patients || [])
      .filter((p) => !p.real)
      .concat(realIds.map((pid) => ({ id: pid, name: nameOf(pid), photo: photoOf(pid), real: true })));

    if (st.dashboardStats) {
      if (st.baseTotalPatients === undefined) {
        st.baseTotalPatients = Number(st.dashboardStats.totalPatients) || 0;
      }
      st.dashboardStats.totalPatients = st.baseTotalPatients + realIds.length;
    }

    const nextOf = (pid) =>
      mine
        .filter((a) => a.patientId === pid && a.status !== "cancelled" && a.date >= localIso(new Date()))
        .sort(byTime)[0];
    st.conversations = realIds
      .map((pid) => {
        const c = convs.find((x) => x.patientId === pid);
        const next = nextOf(pid);
        return {
          id: `pc-${pid}`,
          patientId: pid,
          real: true,
          patientName: nameOf(pid),
          photo: photoOf(pid),
          subtitle: next
            ? `${next.status === "confirmed" ? "Confirmed" : "Pending"} consultation · ${formatDMY(next.date)} ${next.time}`
            : "Patient",
          messages: c ? c.messages.map((m) => ({ sender: m.sender, text: m.text, time: m.time })) : [],
        };
      })
      .concat((st.conversations || []).filter((c) => !c.real));

    // Reviews: seed baseline + real reviews for this doctor.
    const rd = st.reviewsData || (st.reviewsData = { pageSize: 3, reviews: [], breakdown: [] });
    if (!rd.baseline) {
      rd.baseline = {
        breakdown: (rd.breakdown || []).map((b) => ({ ...b })),
        reviews: (rd.reviews || []).slice(),
      };
    }
    const real = db.reviews
      .filter((r) => r.doctorId === dir.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const baseCount = Number(dir.baseReviewsCount) || 0;
    const baseAvg = Number(dir.baseRating) || 0;
    const total = baseCount + real.length;
    const sum = baseAvg * baseCount + real.reduce((s, r) => s + Number(r.rating), 0);
    const baseBreakdown = rd.baseline.breakdown || [];
    const basePercentSum = baseBreakdown.reduce((s, b) => s + (Number(b.percent) || 0), 0);
    rd.breakdown = [5, 4, 3, 2, 1].map((stars) => {
      const b = baseBreakdown.find((x) => Number(x.stars) === stars);
      const baseStars = basePercentSum > 0 && b ? (Number(b.percent) / 100) * baseCount : 0;
      const count = baseStars + real.filter((r) => Number(r.rating) === stars).length;
      const counted = (basePercentSum > 0 ? baseCount : 0) + real.length;
      return { stars, percent: counted > 0 ? Math.round((count / counted) * 100) : 0 };
    });
    rd.totalCount = total;
    rd.average = total > 0 ? (sum / total).toFixed(1) : "0.0";
    rd.reviews = real
      .map((r) => ({
        id: r.id,
        patientId: r.patientId,
        patientName: nameOf(r.patientId),
        photo: photoOf(r.patientId),
        rating: Number(r.rating),
        comment: r.comment || "",
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(r.createdAt)) ? formatLongDate(r.createdAt) : "",
        real: true,
      }))
      .concat(rd.baseline.reviews || []);

    store.save();
  }

  function formatDMY(iso) {
    const [y, m, d] = String(iso || "").split("-");
    return d ? `${d}-${m}-${y}` : iso;
  }

  /* Runs a shared appointment action, then refreshes from shared data. */
  function sharedAppointmentAction(sharedId, status) {
    if (!sharedId || typeof TABIBI_SYNC === "undefined") return { ok: false };
    const result = TABIBI_SYNC.onDoctorAppointmentAction(sharedId, status, DOCTOR_UID);
    hydrateFromShared();
    return result;
  }

  // Changes made in another tab (a patient booking, a new notification...).
  window.addEventListener("storage", (event) => {
    if (!DOCTOR_UID) return;
    if (event.key === TABIBI_STORAGE_KEY) {
      hydrateFromShared();
      document.dispatchEvent(new CustomEvent("tabibi:appointments-changed"));
    }
    if (event.key === doctorStateKey(DOCTOR_UID)) {
      store.reload();
      document.dispatchEvent(new CustomEvent("tabibi:notifications-changed"));
    }
  });

})();
