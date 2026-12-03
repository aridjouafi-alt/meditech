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

  if (bookingForm) {
    bookingForm.noValidate = true;
    attachLiveValidationClear(bookingForm);
  }

  if (bookingDateInput) {
    const todayIso = getTodayISO();
    bookingDateInput.min = todayIso;
    if (!bookingDateInput.value) {
      bookingDateInput.value = todayIso;
    }
  }

  function getFilteredDoctors() {
    const { doctors } = getData();
    const query = (queryInput ? queryInput.value : "").trim().toLowerCase();
    const wilaya = wilayaSelect ? wilayaSelect.value.toLowerCase() : "";
    const specialty = specialtySelect
      ? specialtySelect.value.toLowerCase()
      : "";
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
        const haystack =
          `${doc.name} ${doc.specialty} ${doc.wilaya} ${doc.address} ${doc.shortBio}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (wilaya) {
        const matchKey = String(doc.wilayaKey || slugify(doc.wilaya)).toLowerCase() === wilaya;
        const matchName = doc.wilaya.toLowerCase() === wilaya;
        if (!matchKey && !matchName) return false;
      }

      if (specialty && doc.specialtyKey.toLowerCase() !== specialty) {
        return false;
      }

      if (selectedAvail.length > 0) {
        const hasAvail = selectedAvail.some((tag) =>
          (doc.availability || []).includes(tag),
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
      `,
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
    const ratingStrong = profileModal.querySelector(
      ".doc-profile-rating strong",
    );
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
      infoItems[2].textContent = TABIBI_STORE.getWorkingDays(doc.id).join(", ");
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

    const bookFromProfile = profileModal.querySelector(
      '.modal-actions a[href="#booking-modal"]',
    );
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

    if (bookingForm) {
      clearFormErrors(bookingForm);
      const submitBtn = bookingForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = false;
    }

    const headerTitle = bookingModal.querySelector(".modal-header h3");
    const headerMeta = bookingModal.querySelector(".modal-header p");
    if (headerTitle) headerTitle.textContent = doc.name;
    if (headerMeta) {
      headerMeta.textContent = `${doc.specialty} • ${doc.fee} ${doc.currency} • ${doc.address}`;
    }

    if (bookingDateInput && !bookingDateInput.value) {
      bookingDateInput.value = getTodayISO();
    }

    refreshTimeSlots();
  }

  /* Only free slots: working day, not booked by anyone, not blocked by the
   * doctor, not already past. */
  function refreshTimeSlots() {
    if (!bookingTimeSelect || !selectedDoctorId) return;
    const date = bookingDateInput ? bookingDateInput.value : "";
    const previous = bookingTimeSelect.value;
    if (!date || date < getTodayISO()) {
      bookingTimeSelect.innerHTML = `<option value="">Select a time slot</option>`;
      return;
    }
    const { slots, closed } = TABIBI_STORE.getAvailableSlots(selectedDoctorId, date);
    if (slots.length === 0) {
      bookingTimeSelect.innerHTML = `<option value="">${
        closed ? "The doctor does not work on this day" : "No free slots on this date"
      }</option>`;
      return;
    }
    bookingTimeSelect.innerHTML =
      `<option value="">Select a time slot</option>` +
      slots
        .map((slot) => `<option value="${escapeHtml(slot)}">${escapeHtml(slot)}</option>`)
        .join("");
    if (slots.includes(previous)) bookingTimeSelect.value = previous;
  }

  if (bookingDateInput) {
    bookingDateInput.addEventListener("change", refreshTimeSlots);
  }
  // A doctor saved new working hours or someone booked (another tab):
  // the offered slots follow immediately.
  window.addEventListener("storage", (e) => {
    if (e.key === TABIBI_STORAGE_KEY || String(e.key || "").startsWith(TABIBI_DOCTOR_KEY)) {
      refreshTimeSlots();
    }
  });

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
    const bookFromProfile = profileModal.querySelector(
      '.modal-actions a[href="#booking-modal"]',
    );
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
      clearFormErrors(bookingForm);

      const data = getData();
      const doc = getDoctorById(data, selectedDoctorId) || data.doctors[0];
      if (!doc) {
        showFormFeedback(
          bookingForm,
          "Unable to find the selected doctor.",
          "error",
        );
        return;
      }

      const todayIso = getTodayISO();
      const dateVal = bookingDateInput ? bookingDateInput.value.trim() : "";
      const timeVal = bookingTimeSelect ? bookingTimeSelect.value.trim() : "";
      const visitTypeVal = visitTypeSelect ? visitTypeSelect.value.trim() : "";
      const reasonVal = bookingReasonInput
        ? bookingReasonInput.value.trim()
        : "";

      let isValid = true;

      if (!dateVal) {
        showFieldError(bookingDateInput, "Please choose an appointment date.");
        isValid = false;
      } else if (dateVal < todayIso) {
        showFieldError(
          bookingDateInput,
          "Appointment date cannot be in the past.",
        );
        isValid = false;
      } else {
        markFieldValid(bookingDateInput);
      }

      if (!timeVal) {
        showFieldError(
          bookingTimeSelect,
          "Please select an available time slot.",
        );
        isValid = false;
      } else {
        markFieldValid(bookingTimeSelect);
      }

      if (!visitTypeVal) {
        showFieldError(visitTypeSelect, "Please select a visit type.");
        isValid = false;
      } else {
        markFieldValid(visitTypeSelect);
      }

      if (reasonVal.length < 5) {
        showFieldError(
          bookingReasonInput,
          "Please describe your reason for the visit (at least 5 characters).",
        );
        isValid = false;
      } else if (reasonVal.length > 300) {
        showFieldError(
          bookingReasonInput,
          "Reason for visit must be under 300 characters.",
        );
        isValid = false;
      } else {
        markFieldValid(bookingReasonInput);
      }

      if (!isValid) {
        showFormFeedback(
          bookingForm,
          "Please fix the highlighted fields before confirming your booking.",
          "error",
        );
        return;
      }

      const result = TABIBI_STORE.bookAppointment({
        doctorId: doc.id,
        date: dateVal,
        time: timeVal,
        visitType: visitTypeVal,
        reason: reasonVal,
      });

      if (!result.ok) {
        const messages = {
          taken: [
            "This time slot is no longer available.",
            "That slot was just booked. Please choose another date or time slot.",
          ],
          clash: [
            "You already have another appointment at this date and time.",
            "Duplicate appointment detected. Please choose another date or time slot.",
          ],
        };
        const [fieldMsg, formMsg] = messages[result.error] || [
          "Please select an available time slot.",
          "Could not save your booking. Please try again.",
        ];
        showFieldError(bookingTimeSelect, fieldMsg);
        showFormFeedback(bookingForm, formMsg, "error");
        refreshTimeSlots();
        return;
      }

      const submitBtn = bookingForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const successText = `Booking request sent to ${doc.name} for ${formatDateDMY(dateVal)} at ${timeVal}. Redirecting to your appointments...`;
      showFormFeedback(bookingForm, successText, "success");
      showToast(`Appointment requested with ${doc.name}.`, "success");

      setTimeout(() => {
        bookingForm.reset();
        clearFormErrors(bookingForm);
        window.location.hash = "";
        window.location.href = "appointments.html";
      }, 1300);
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
