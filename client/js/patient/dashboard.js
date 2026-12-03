document.addEventListener("DOMContentLoaded", () => {
  const data = getData();
  const { patient, appointments, prescriptions, conversations, notifications } = data;

  const welcomeName = document.querySelector(".patient-welcome span");
  if (welcomeName) {
    welcomeName.textContent = patient.firstName;
  }

  const todayIso = getTodayISO();
  const upcoming = appointments
    .filter(
      (a) => (a.status === "confirmed" || a.status === "pending") && a.date >= todayIso
    )
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const confirmedCount = upcoming.filter((a) => a.status === "confirmed").length;
  const pendingCount = upcoming.filter((a) => a.status === "pending").length;

  const activeRx = prescriptions.filter((rx) => rx.status === "active");

  const unreadConversations = conversations.filter((c) => c.unreadCount > 0);
  const unreadMessagesCount = unreadConversations.reduce(
    (sum, c) => sum + c.unreadCount,
    0
  );
  const unreadSenderNames = unreadConversations
    .map((c) => {
      const doc = getDoctorById(data, c.doctorId);
      if (!doc) return "";
      const parts = doc.name.split(" ");
      return `Dr. ${parts[parts.length - 1]}`;
    })
    .filter(Boolean);

  const unreadNotifications = notifications.filter((n) => !n.read);

  const statCards = document.querySelectorAll(".dashboard-stats .stat-card");
  if (statCards.length >= 4) {
    statCards[0].querySelector(".stat-value").textContent = upcoming.length;
    statCards[0].querySelector(".stat-note").textContent =
      upcoming.length > 0
        ? `${confirmedCount} confirmed, ${pendingCount} pending`
        : "No upcoming visits";

    statCards[1].querySelector(".stat-value").textContent = activeRx.length;
    statCards[1].querySelector(".stat-note").textContent =
      activeRx.length > 0
        ? `${prescriptions.length} total on record`
        : "No active prescriptions";

    statCards[2].querySelector(".stat-value").textContent = unreadMessagesCount;
    statCards[2].querySelector(".stat-note").textContent =
      unreadMessagesCount > 0
        ? `From ${unreadSenderNames.slice(0, 2).join(" & ")}`
        : "All messages read";

    statCards[3].querySelector(".stat-value").textContent =
      unreadNotifications.length;
    statCards[3].querySelector(".stat-note").textContent =
      unreadNotifications.length > 0
        ? "Unread updates waiting"
        : "You are all caught up";
  }

  const panels = document.querySelectorAll(".dashboard-overview-grid .overview-panel");
  if (panels[0]) {
    renderNextConsultation(panels[0], data, upcoming[0] || null);
  }
  if (panels[1]) {
    renderRecentUpdates(panels[1], data);
  }
});

function renderNextConsultation(panel, data, nextApt) {
  const headerHtml = `
    <div class="panel-header">
      <h2 class="panel-title">Next Consultation</h2>
      <a href="appointments.html" class="panel-link">View all</a>
    </div>
  `;

  if (!nextApt) {
    panel.innerHTML = `
      ${headerHtml}
      <p class="subtitle">You have no upcoming consultations scheduled.</p>
      <div class="panel-actions">
        <a href="find-doctors.html" class="btn btn-primary">Find a Doctor</a>
      </div>
    `;
    return;
  }

  const doctor = getDoctorById(data, nextApt.doctorId);
  if (!doctor) return;

  const statusClass =
    nextApt.status === "confirmed" ? "status-confirmed" : "status-pending";
  const statusLabel =
    nextApt.status.charAt(0).toUpperCase() + nextApt.status.slice(1);
  const convId = getConversationIdForDoctor(doctor.id);

  panel.innerHTML = `
    ${headerHtml}
    <div class="doctor-info">
      <img
        src="${escapeHtml(doctor.avatar)}"
        alt="${escapeHtml(doctor.name)}"
        class="doctor-pic"
      />
      <div class="doctor-main-info">
        <h3 class="doctor-name">${escapeHtml(doctor.name)}</h3>
        <p class="doctor-speciality">${escapeHtml(doctor.specialty)}</p>
        <p class="doctor-location">${escapeHtml(doctor.wilaya)}</p>
      </div>
    </div>

    <dl class="details-list">
      <div class="detail-item">
        <dt class="detail-label">Date</dt>
        <dd class="detail-value">
          <time datetime="${escapeHtml(nextApt.date)}">${formatDateDMY(nextApt.date)}</time>
        </dd>
      </div>
      <div class="detail-item">
        <dt class="detail-label">Time</dt>
        <dd class="detail-value">
          <time datetime="${escapeHtml(nextApt.time)}">${escapeHtml(nextApt.time)}</time>
        </dd>
      </div>
      <div class="detail-item">
        <dt class="detail-label">Status</dt>
        <dd class="detail-value">
          <span class="status-badge ${statusClass}">${statusLabel}</span>
        </dd>
      </div>
    </dl>

    <div class="panel-actions">
      <a href="chat.html#${escapeHtml(convId)}" class="btn btn-primary">Message Doctor</a>
      <a href="appointments.html" class="btn btn-secondary">Manage Booking</a>
    </div>
  `;
}

function renderRecentUpdates(panel, data) {
  const list = panel.querySelector(".recent-list");
  if (!list) return;

  const items = data.notifications.slice(0, 3);
  if (items.length === 0) {
    list.innerHTML = `
      <li class="recent-item">
        <div class="recent-item-info">
          <span class="recent-item-title">No recent updates</span>
          <span class="recent-item-sub">Your latest notifications will appear here.</span>
        </div>
      </li>
    `;
    return;
  }

  list.innerHTML = items
    .map((notif) => {
      const btnText =
        notif.category === "messages"
          ? "Reply"
          : notif.category === "prescriptions"
          ? "View"
          : "Details";
      const safeLink = (notif.link || "inbox.html").replace(
        "consultations-history.html",
        "history.html"
      );

      return `
        <li class="recent-item">
          <div class="recent-item-info">
            <span class="recent-item-title">${escapeHtml(notif.title)}</span>
            <span class="recent-item-sub">${escapeHtml(notif.time)}</span>
          </div>
          <a href="${escapeHtml(safeLink)}" class="btn btn-secondary">${btnText}</a>
        </li>
      `;
    })
    .join("");
}
