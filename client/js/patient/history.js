document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.querySelector(".consultations-list");
  const filterForm = document.querySelector(".filter-bar");
  const searchInput = document.querySelector("#history-search");
  const specialtySelect = document.querySelector("#history-specialty");

  const ratingModal = document.querySelector("#rating-modal");
  const modalCard = ratingModal ? ratingModal.querySelector(".modal-card") : null;
  const modalSubtitle = ratingModal
    ? ratingModal.querySelector(".modal-subtitle")
    : null;
  const submitRatingLink = ratingModal
    ? ratingModal.querySelector(".modal-actions .btn-primary")
    : null;
  const ratingRadios = ratingModal
    ? ratingModal.querySelectorAll('input[name="consultation-rating"]')
    : [];
  const commentInput = ratingModal
    ? ratingModal.querySelector("#rating-comment-input")
    : null;

  if (!listEl) return;

  let activeConsultationId = null;

  ratingRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (modalCard) clearFormFeedback(modalCard);
    });
  });

  function renderHistory() {
    const data = getData();
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const specialty = (specialtySelect ? specialtySelect.value : "").toLowerCase();

    const filtered = data.consultationsHistory.filter((item) => {
      const doc = getDoctorById(data, item.doctorId);
      if (!doc) return false;

      if (specialty && doc.specialtyKey.toLowerCase() !== specialty) {
        return false;
      }

      if (query) {
        const hay = `${doc.name} ${doc.specialty} ${doc.wilaya} ${item.doctorNote || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <article class="card consultation-card">
          <p class="doctor-note-text">No past consultations match your filter.</p>
        </article>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const doc = getDoctorById(data, item.doctorId);
        if (!doc) return "";

        const isRated = item.rating !== null && item.rating !== undefined;
        const ratingHtml = isRated
          ? `
            <div class="consultation-rating">
              <svg class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>Rated ${Number(item.rating).toFixed(1)} / 5</span>
            </div>
          `
          : `
            <div class="consultation-rating is-unrated">
              <span>Not rated yet</span>
            </div>
          `;

        const rateBtnText = isRated ? "Update Rating" : "Rate Consultation";

        return `
          <article class="card consultation-card" data-consultation-id="${escapeHtml(item.id)}">
            <div class="consultation-header">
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
              <span class="status-badge status-completed">Completed</span>
            </div>

            <dl class="details-list">
              <div class="detail-item">
                <dt class="detail-label">Date</dt>
                <dd class="detail-value">${formatDateDMY(item.date)}</dd>
              </div>
              <div class="detail-item">
                <dt class="detail-label">Time</dt>
                <dd class="detail-value">${escapeHtml(item.time)}</dd>
              </div>
              <div class="detail-item">
                <dt class="detail-label">Consultation fee</dt>
                <dd class="detail-value">${item.fee} ${escapeHtml(doc.currency)}</dd>
              </div>
            </dl>

            <div class="doctor-note">
              <span class="doctor-note-label">Doctor's Summary Note</span>
              <p class="doctor-note-text">${escapeHtml(item.doctorNote)}</p>
            </div>

            <div class="consultation-footer">
              ${ratingHtml}
              <div class="consultation-actions">
                <a
                  href="#rating-modal"
                  class="btn btn-accent open-rate-link"
                  data-consultation-id="${escapeHtml(item.id)}"
                >${rateBtnText}</a>
                ${
                  item.prescriptionId
                    ? `<a href="prescriptions.html" class="btn btn-primary">View Prescription</a>`
                    : ""
                }
                <a href="find-doctors.html" class="btn btn-secondary">Book Again</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  listEl.addEventListener("click", (e) => {
    const rateLink = e.target.closest(".open-rate-link");
    if (!rateLink) return;

    if (modalCard) clearFormFeedback(modalCard);

    activeConsultationId = rateLink.dataset.consultationId;
    const data = getData();
    const item = data.consultationsHistory.find(
      (c) => c.id === activeConsultationId
    );
    const doc = item ? getDoctorById(data, item.doctorId) : null;

    if (modalSubtitle && doc && item) {
      modalSubtitle.textContent = `${doc.name} • ${doc.specialty} (${formatDateDMY(item.date)})`;
    }

    ratingRadios.forEach((radio) => {
      radio.checked =
        item && item.rating !== null && Number(radio.value) === Math.round(item.rating);
    });
    if (commentInput) commentInput.value = (item && item.reviewComment) || "";
  });

  if (submitRatingLink) {
    submitRatingLink.addEventListener("click", (e) => {
      e.preventDefault();
      if (!activeConsultationId) {
        window.location.hash = "";
        return;
      }

      const checkedRadio = Array.from(ratingRadios).find((r) => r.checked);
      if (!checkedRadio) {
        if (modalCard) {
          showFormFeedback(
            modalCard,
            "Please select a star rating from 1 to 5 before submitting.",
            "error"
          );
        }
        return;
      }

      const newScore = Number(checkedRadio.value);
      const comment = commentInput ? commentInput.value.trim() : "";
      const result = TABIBI_STORE.submitReview(activeConsultationId, newScore, comment);
      if (!result.ok) {
        if (modalCard) {
          showFormFeedback(
            modalCard,
            result.error === "not-completed"
              ? "Only completed consultations can be rated."
              : "Could not save your rating. Please try again.",
            "error"
          );
        }
        return;
      }
      const doc = result.doctor;

      activeConsultationId = null;
      if (modalCard) clearFormFeedback(modalCard);
      if (commentInput) commentInput.value = "";
      window.location.hash = "";
      renderHistory();
      showToast(
        result.isUpdate
          ? `Your rating for ${doc ? doc.name : "the doctor"} was updated to ${newScore} stars.`
          : `Your ${newScore}-star rating for ${doc ? doc.name : "the doctor"} was saved.`,
        "success"
      );
    });
  }

  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderHistory();
    });
  }
  if (searchInput) searchInput.addEventListener("input", renderHistory);
  if (specialtySelect) specialtySelect.addEventListener("change", renderHistory);

  renderHistory();
});
