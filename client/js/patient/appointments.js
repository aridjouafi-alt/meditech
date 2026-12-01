document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.querySelector(".appointments-list");
  if (!listEl) return;

  const filterForm = document.querySelector(".filter-bar");
  const searchInput = document.querySelector("#appointments-search, .filter-input");
  const statusSelect = document.querySelector("#appointments-status, .filter-select");

  function renderAppointments() {
    const data = getData();
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const statusFilter = (statusSelect ? statusSelect.value : "").toLowerCase();

    const filtered = data.appointments
      .filter((apt) => {
        const doc = getDoctorById(data, apt.doctorId);
        if (!doc) return false;

        if (statusFilter && apt.status.toLowerCase() !== statusFilter) {
          return false;
        }

        if (query) {
          const hay = `${doc.name} ${doc.specialty} ${doc.wilaya} ${apt.reason || ""}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }

        return true;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <article class="card appointment-card">
          <p class="subtitle">No upcoming appointments found.</p>
          <div class="appointment-actions">
            <a href="find-doctors.html" class="btn btn-primary">Find a Doctor</a>
          </div>
        </article>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((apt) => {
        const doc = getDoctorById(data, apt.doctorId);
        if (!doc) return "";

        const statusClass =
          apt.status === "confirmed"
            ? "status-confirmed"
            : apt.status === "cancelled"
            ? "status-cancelled"
            : "status-pending";
        const statusLabel =
          apt.status.charAt(0).toUpperCase() + apt.status.slice(1);
        const convId = getConversationIdForDoctor(doc.id);

        return `
          <article class="card appointment-card" data-appointment-id="${escapeHtml(apt.id)}">
            <div class="appointment-header">
              <div class="doctor-info">
                <img
                  src="${escapeHtml(doc.avatar)}"
                  alt="${escapeHtml(doc.name)}"
                  class="doctor-pic"
                />
                <div class="doctor-main-info">
                  <h2 class="doctor-name">${escapeHtml(doc.name)}</h2>
                  <p class="doctor-speciality">${escapeHtml(doc.specialty)}</p>
                  <p class="doctor-location">${escapeHtml(doc.wilaya)}</p>
                </div>
              </div>
              <span class="status-badge ${statusClass}">${statusLabel}</span>
            </div>

            <dl class="details-list">
              <div class="detail-item">
                <dt class="detail-label">Date</dt>
                <dd class="detail-value">${formatDateDMY(apt.date)}</dd>
              </div>
              <div class="detail-item">
                <dt class="detail-label">Time</dt>
                <dd class="detail-value">${escapeHtml(apt.time)}</dd>
              </div>
              <div class="detail-item">
                <dt class="detail-label">Consultation fee</dt>
                <dd class="detail-value">${apt.fee} ${escapeHtml(doc.currency)}</dd>
              </div>
            </dl>

            <div class="appointment-actions">
              <a href="chat.html#${escapeHtml(convId)}" class="btn btn-primary">Message Doctor</a>
              ${
                apt.status !== "cancelled"
                  ? `<button type="button" class="btn btn-secondary complete-apt-btn" data-id="${escapeHtml(apt.id)}">Mark Completed</button>
                     <button type="button" class="btn btn-secondary cancel-apt-btn" data-id="${escapeHtml(apt.id)}">Cancel</button>`
                  : `<a href="find-doctors.html" class="btn btn-secondary">Book Again</a>`
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  listEl.addEventListener("click", (e) => {
    const cancelBtn = e.target.closest(".cancel-apt-btn");
    if (cancelBtn) {
      const id = cancelBtn.dataset.id;
      const data = getData();
      const apt = data.appointments.find((a) => a.id === id);
      if (!apt) return;
      const doc = getDoctorById(data, apt.doctorId);

      showConfirmDialog({
        title: "Cancel Appointment",
        message: `Are you sure you want to cancel your appointment with ${doc ? doc.name : "your doctor"} on ${formatDateDMY(apt.date)} at ${apt.time}?`,
        confirmText: "Yes, Cancel",
        cancelText: "Keep Appointment",
        danger: true,
        onConfirm: () => {
          const latestData = getData();
          const targetApt = latestData.appointments.find((a) => a.id === id);
          if (!targetApt) return;
          const targetDoc = getDoctorById(latestData, targetApt.doctorId);

          targetApt.status = "cancelled";
          latestData.notifications.unshift({
            id: generateId("notif"),
            patientId: latestData.patient.id,
            category: "appointments",
            title: `Appointment cancelled with ${targetDoc ? targetDoc.name : "Doctor"}`,
            message: `Your appointment scheduled for ${formatDateDMY(targetApt.date)} at ${targetApt.time} was cancelled.`,
            time: "Just now",
            read: false,
            link: "appointments.html",
          });
          saveData(latestData);
          renderAppointments();
          showToast(
            `Appointment with ${targetDoc ? targetDoc.name : "Doctor"} was cancelled.`,
            "error"
          );
        },
      });
      return;
    }

    const completeBtn = e.target.closest(".complete-apt-btn");
    if (completeBtn) {
      const id = completeBtn.dataset.id;
      const data = getData();
      const idx = data.appointments.findIndex((a) => a.id === id);
      if (idx === -1) return;

      const [apt] = data.appointments.splice(idx, 1);
      const doc = getDoctorById(data, apt.doctorId);

      data.consultationsHistory.unshift({
        id: generateId("hist"),
        patientId: data.patient.id,
        doctorId: apt.doctorId,
        date: apt.date,
        time: apt.time,
        fee: apt.fee,
        status: "completed",
        doctorNote:
          apt.reason || "Consultation completed. Follow prescribed care instructions.",
        rating: null,
        prescriptionId: null,
      });

      saveData(data);
      renderAppointments();
      showToast(
        `Consultation with ${doc ? doc.name : "Doctor"} moved to Consultations History.`,
        "success"
      );
    }
  });

  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderAppointments();
    });
  }
  if (searchInput) searchInput.addEventListener("input", renderAppointments);
  if (statusSelect) statusSelect.addEventListener("change", renderAppointments);

  renderAppointments();
});
