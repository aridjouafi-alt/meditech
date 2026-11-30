document.addEventListener("DOMContentLoaded", () => {
  const doctorsListEl = document.querySelector(".doctors-list");
  const searchForm = document.querySelector(".search-form");
  const filterForm = document.querySelector(".filter-form");
  const queryInput = document.querySelector('input[name="query"]');
  const wilayaSelect = document.querySelector("#wilaya");
  const specialtySelect = document.querySelector('select[name="specialty"]');
  const availCheckboxes = document.querySelectorAll('input[name="avail"]');
  const feeRadios = document.querySelectorAll('input[name="fee"]');

  const bookingModal = document.querySelector("#booking-modal");
  const bookingForm = document.querySelector(".booking-form");
  const bookingDateInput = document.querySelector("#booking-date");
  const bookingTimeSelect = document.querySelector("#booking-time");
  const visitTypeSelect = document.querySelector("#visit-type");
  const bookingReasonInput = document.querySelector("#booking-reason");

  const profileModal = document.querySelector("#doctor-profile-modal");

  if (!doctorsListEl) return;

  let selectedDoctorId = null;

  if (bookingDateInput) {
    const todayIso = new Date().toISOString().split("T")[0];
    bookingDateInput.min = todayIso;
    if (!bookingDateInput.value) {
      bookingDateInput.value = todayIso;
    }
  }

  function getFilteredDoctors() {
    const { doctors } = getData();
    const query = (queryInput ? queryInput.value : "").trim().toLowerCase();
    const wilaya = wilayaSelect ? wilayaSelect.value.toLowerCase() : "";
    const specialty = specialtySelect ? specialtySelect.value.toLowerCase() : "";
    const selectedAvail = Array.from(availCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
    const selectedFeeRadio = Array.from(feeRadios).find((r) => r.checked);
    const maxFee =
      selectedFeeRadio && selectedFeeRadio.value !== "all"
        ? Number(selectedFeeRadio.value)
        : Infinity;

    return doctors.filter((doc) => {
      if (query) {
        const haystack = `${doc.name} ${doc.specialty} ${doc.wilaya} ${doc.address} ${doc.shortBio}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (wilaya) {
        const matchKey = doc.wilayaKey.toLowerCase() === wilaya;
        const matchName = doc.wilaya.toLowerCase() === wilaya;
        if (!matchKey && !matchName) return false;
      }

      if (specialty && doc.specialtyKey.toLowerCase() !== specialty) {
        return false;
      }

      if (selectedAvail.length > 0) {
        const hasAvail = selectedAvail.some((tag) =>
          (doc.availability || []).includes(tag)
        );
        if (!hasAvail) return false;
      }

      if (doc.fee > maxFee) {
        return false;
      }

      return true;
    });
  }

  function renderDoctors() {
    const filtered = getFilteredDoctors();

    if (filtered.length === 0) {
      doctorsListEl.innerHTML = `
        <article class="doctor-card">
          <h3>No doctors match your filters</h3>
          <p class="brief-description">Try clearing your search query or adjusting the wilaya, specialty, or consultation fee filters.</p>
        </article>
      `;
      return;
    }

    doctorsListEl.innerHTML = filtered
      .map(
        (doc) => `
        <article class="doctor-card" data-doctor-id="${escapeHtml(doc.id)}">
          <div class="doctor-info">
            <img
              src="${escapeHtml(doc.avatar)}"
              alt="${escapeHtml(doc.name)}"
              class="doctor-pic"
            />
            <div class="doctor-main-info">
              <h3>${escapeHtml(doc.name)}</h3>
              <p class="doctor-speciality">${escapeHtml(doc.specialty)}</p>
              <p class="doctor-location">${escapeHtml(doc.wilaya)}</p>
            </div>
          </div>
          <div class="rating">
            <img
              src="../../assets/icons/star-svgrepo-com.svg"
              alt=""
              class="star-icon"
            />
            <strong>${Number(doc.rating).toFixed(1)}</strong>
            <span class="reviews">(${doc.reviewsCount} reviews)</span>
          </div>
          <p class="brief-description">${escapeHtml(doc.shortBio)}</p>
          <div class="booking">
            <div class="fee">
              <span>Consultation fee</span>
              <span class="fee-value">${doc.fee} ${escapeHtml(doc.currency)}</span>
            </div>
            <div class="actions">
              <a href="#doctor-profile-modal" class="cta-profile" data-doctor-id="${escapeHtml(doc.id)}">Profile</a>
              <a href="#booking-modal" class="cta-book" data-doctor-id="${escapeHtml(doc.id)}">Book</a>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  function populateProfileModal(doctorId) {
    if (!profileModal) return;
    const data = getData();
    const doc = getDoctorById(data, doctorId);
    if (!doc) return;

    selectedDoctorId = doc.id;

    const avatar = profileModal.querySelector(".doc-profile-avatar");
    const badge = profileModal.querySelector(".doc-specialty-badge");
    const title = profileModal.querySelector(".doc-profile-hero h3");
    const ratingStrong = profileModal.querySelector(".doc-profile-rating strong");
    const ratingCount = profileModal.querySelector(".doc-profile-rating span");

    if (avatar) {
      avatar.src = doc.avatar;
      avatar.alt = doc.name;
    }
    if (badge) badge.textContent = doc.specialty;
    if (title) title.textContent = doc.name;
    if (ratingStrong) ratingStrong.textContent = Number(doc.rating).toFixed(1);
    if (ratingCount) ratingCount.textContent = `(${doc.reviewsCount} reviews)`;

    const infoItems = profileModal.querySelectorAll(".doc-info-item strong");
    if (infoItems.length >= 4) {
      infoItems[0].textContent = doc.address;
      infoItems[1].textContent = `${doc.fee} ${doc.currency}`;
      infoItems[2].textContent = (doc.workingDays || []).join(", ");
      infoItems[3].textContent = doc.phone;
    }

    const aboutP = profileModal.querySelector(".doc-profile-section p");
    if (aboutP) aboutP.textContent = doc.fullBio || doc.shortBio;

    const tagsEl = profileModal.querySelector(".doc-tags");
    if (tagsEl) {
      tagsEl.innerHTML = (doc.services || [])
        .map((service) => `<span>${escapeHtml(service)}</span>`)
        .join("");
    }

    const slotsEl = profileModal.querySelector(".doc-slots");
    if (slotsEl) {
      slotsEl.innerHTML = (doc.timeSlots || [])
        .map((slot) => `<span>${escapeHtml(slot)}</span>`)
        .join("");
    }

    const bookFromProfile = profileModal.querySelector('.modal-actions a[href="#booking-modal"]');
    if (bookFromProfile) {
      bookFromProfile.dataset.doctorId = doc.id;
    }
  }

  function populateBookingModal(doctorId) {
    if (!bookingModal) return;
    const data = getData();
    const doc = getDoctorById(data, doctorId);
    if (!doc) return;

    selectedDoctorId = doc.id;

    const headerTitle = bookingModal.querySelector(".modal-header h3");
    const headerMeta = bookingModal.querySelector(".modal-header p");
    if (headerTitle) headerTitle.textContent = doc.name;
    if (headerMeta) {
      headerMeta.textContent = `${doc.specialty} • ${doc.fee} ${doc.currency} • ${doc.address}`;
    }

    if (bookingTimeSelect) {
      const slots = doc.timeSlots && doc.timeSlots.length > 0
        ? doc.timeSlots
        : ["09:00", "10:00", "11:00", "14:00", "15:00"];
      bookingTimeSelect.innerHTML =
        `<option value="">Select a time slot</option>` +
        slots
          .map(
            (slot) =>
              `<option value="${escapeHtml(slot)}">${escapeHtml(slot)}</option>`
          )
          .join("");
    }
  }

  doctorsListEl.addEventListener("click", (e) => {
    const profileBtn = e.target.closest(".cta-profile");
    if (profileBtn) {
      populateProfileModal(profileBtn.dataset.doctorId);
      return;
    }

    const bookBtn = e.target.closest(".cta-book");
    if (bookBtn) {
      populateBookingModal(bookBtn.dataset.doctorId);
    }
  });

  if (profileModal) {
    const bookFromProfile = profileModal.querySelector('.modal-actions a[href="#booking-modal"]');
    if (bookFromProfile) {
      bookFromProfile.addEventListener("click", () => {
        if (bookFromProfile.dataset.doctorId) {
          populateBookingModal(bookFromProfile.dataset.doctorId);
        }
      });
    }
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = getData();
      const doc =
        getDoctorById(data, selectedDoctorId) || data.doctors[0];
      if (!doc) return;

      const dateVal = bookingDateInput ? bookingDateInput.value : "";
      const timeVal = bookingTimeSelect ? bookingTimeSelect.value : "";
      const visitTypeVal = visitTypeSelect ? visitTypeSelect.value : "in-person";
      const reasonVal = bookingReasonInput ? bookingReasonInput.value.trim() : "";

      if (!dateVal || !timeVal) {
        alert("Please select a date and time slot.");
        return;
      }

      const newAppointment = {
        id: generateId("apt"),
        patientId: data.patient.id,
        doctorId: doc.id,
        date: dateVal,
        time: timeVal,
        visitType: visitTypeVal,
        reason: reasonVal || "General consultation",
        fee: doc.fee,
        status: "pending",
      };

      data.appointments.unshift(newAppointment);

      data.notifications.unshift({
        id: generateId("notif"),
        patientId: data.patient.id,
        category: "appointments",
        title: `Appointment requested with ${doc.name}`,
        message: `Your ${doc.specialty} request for ${formatDateDMY(dateVal)} at ${timeVal} in ${doc.wilaya} has been submitted.`,
        time: "Just now",
        read: false,
        link: "appointments.html",
      });

      saveData(data);
      bookingForm.reset();
      window.location.hash = "";
      alert(`Booking request sent to ${doc.name} for ${formatDateDMY(dateVal)} at ${timeVal}.`);
      window.location.href = "appointments.html";
    });
  }

  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderDoctors();
    });
  }

  if (queryInput) queryInput.addEventListener("input", renderDoctors);
  if (wilayaSelect) wilayaSelect.addEventListener("change", renderDoctors);

  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderDoctors();
    });
    filterForm.addEventListener("change", renderDoctors);
    filterForm.addEventListener("reset", () => {
      if (queryInput) queryInput.value = "";
      if (wilayaSelect) wilayaSelect.value = "";
      setTimeout(renderDoctors, 0);
    });
  }

  renderDoctors();
});
