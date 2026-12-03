document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.querySelector(".appointments-list");
  if (!listEl) return;

  const filterForm = document.querySelector(".filter-bar");
  const searchInput = document.querySelector("#appointments-search, .filter-input");
  const statusSelect = document.querySelector("#appointments-status, .filter-select");
  const calendarTable = document.querySelector("#patient-mini-calendar");
  const calendarNote = document.querySelector("#calendar-filter-note");

  const today = new Date();
  let calYear = today.getFullYear();
  let calMonth = today.getMonth();
  let selectedDate = "";

  /* An appointment can be completed once its time has passed. */
  function isPast(apt) {
    return localDateTimeMs(apt.date, apt.time) <= Date.now();
  }

  function renderCalendar(data) {
    if (!calendarTable || !window.TABIBI_UI) return;
    const marks = {};
    data.appointments
      .filter((a) => a.status !== "cancelled")
      .forEach((a) => {
        const doc = getDoctorById(data, a.doctorId);
        const label = `${a.time} ${doc ? doc.name : ""}`.trim();
        marks[a.date] = marks[a.date] ? `${marks[a.date]}, ${label}` : label;
      });

    TABIBI_UI.renderMonthCalendar(calendarTable, {
      year: calYear,
      month: calMonth,
      marks,
      selected: selectedDate,
      onNavigate(delta) {
        const d = new Date(calYear, calMonth + delta, 1);
        calYear = d.getFullYear();
        calMonth = d.getMonth();
        renderCalendar(getData());
      },
      onSelect(iso) {
        selectedDate = selectedDate === iso ? "" : iso;
        renderAppointments();
      },
    });

    if (calendarNote) {
      if (selectedDate) {
        calendarNote.hidden = false;
        calendarNote.innerHTML = `<span>Showing appointments on</span> <strong data-i18n-skip>${formatDateDMY(selectedDate)}</strong><button type="button" class="calendar-clear">Show all</button>`;
        calendarNote.querySelector(".calendar-clear").addEventListener("click", () => {
          selectedDate = "";
          renderAppointments();
        });
      } else {
        calendarNote.hidden = true;
        calendarNote.innerHTML = "";
      }
    }
  }

  function renderAppointments() {
    const data = getData();
    renderCalendar(data);
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const statusFilter = (statusSelect ? statusSelect.value : "").toLowerCase();

    const filtered = data.appointments
      .filter((apt) => {
        const doc = getDoctorById(data, apt.doctorId);
        if (!doc) return false;

        if (statusFilter && apt.status.toLowerCase() !== statusFilter) {
          return false;
        }

        if (selectedDate && apt.date !== selectedDate) return false;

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
        const past = isPast(apt);

        let actions;
        if (apt.status === "cancelled") {
          actions = `<a href="find-doctors.html" class="btn btn-secondary">Book Again</a>`;
        } else {
          actions = "";
          if (past && apt.status === "confirmed") {
            actions += `<button type="button" class="btn btn-secondary complete-apt-btn" data-id="${escapeHtml(apt.id)}">Mark Completed</button>`;
          }
          if (!past) {
            actions += `<button type="button" class="btn btn-secondary reschedule-apt-btn" data-id="${escapeHtml(apt.id)}">Reschedule</button>`;
          }
          actions += `<button type="button" class="btn btn-secondary cancel-apt-btn" data-id="${escapeHtml(apt.id)}">Cancel</button>`;
        }

        return `
          <article class="card appointment-card" data-appointment-id="${escapeHtml(apt.id)}">
            <div class="appointment-header">
              <div class="doctor-info">
                <img
                  src="${escapeHtml(doc.avatar)}"
                  alt="${escapeHtml(doc.name)}"
                  class="doctor-pic"
                />
                <div class="doctor-main-info" data-i18n-skip>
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
                <dd class="detail-value">${escapeHtml(apt.fee)} ${escapeHtml(doc.currency)}</dd>
              </div>
            </dl>

            <div class="appointment-actions">
              <a href="chat.html#${escapeHtml(convId)}" class="btn btn-primary">Message Doctor</a>
              ${actions}
            </div>
          </article>
        `;
      })
      .join("");
  }

  listEl.addEventListener("click", (e) => {
    const rescheduleBtn = e.target.closest(".reschedule-apt-btn");
    if (rescheduleBtn) {
      const data = getData();
      const apt = data.appointments.find((a) => a.id === rescheduleBtn.dataset.id);
      if (!apt) return;
      const doc = getDoctorById(data, apt.doctorId);
      showRescheduleDialog(apt, doc, (updated) => {
        renderAppointments();
        showToast(
          `Appointment with ${doc ? doc.name : "your doctor"} moved to ${formatDateDMY(updated.date)} at ${updated.time}.`,
          "success",
        );
      });
      return;
    }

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
          const result = TABIBI_STORE.cancelAppointment(id);
          if (!result.ok) {
            showToast("Could not cancel this appointment.", "error");
            return;
          }
          renderAppointments();
          showToast(
            `Appointment with ${result.doctor ? result.doctor.name : "Doctor"} was cancelled.`,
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
      if (data.appointments[idx].status !== "confirmed" || !isPast(data.appointments[idx])) {
        showToast("Only confirmed appointments that already took place can be completed.", "error");
        return;
      }

      const [apt] = data.appointments.splice(idx, 1);
      const doc = getDoctorById(data, apt.doctorId);

      data.consultationsHistory.unshift({
        id: generateId("hist"),
        patientId: data.patient.id,
        doctorId: apt.doctorId,
        appointmentId: apt.id,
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
  document.addEventListener("tabibi:language-changed", renderAppointments);

  // Another tab (e.g. the doctor) changed the data: refresh.
  window.addEventListener("storage", (e) => {
    if (e.key === TABIBI_STORAGE_KEY) renderAppointments();
  });

  renderAppointments();
});
