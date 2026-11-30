document.addEventListener("DOMContentLoaded", () => {
  const gridEl = document.querySelector(".prescriptions-grid");
  const filterForm = document.querySelector(".filter-bar");
  const searchInput = document.querySelector("#rx-search");
  const statusSelect = document.querySelector("#rx-status");

  if (!gridEl) return;

  function renderPrescriptions() {
    const data = getData();
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const statusFilter = (statusSelect ? statusSelect.value : "").toLowerCase();

    const filtered = data.prescriptions.filter((rx) => {
      const doc = getDoctorById(data, rx.doctorId);
      if (!doc) return false;

      if (statusFilter && rx.status.toLowerCase() !== statusFilter) {
        return false;
      }

      if (query) {
        const medsText = (rx.medications || [])
          .map((m) => `${m.name} ${m.dosage}`)
          .join(" ");
        const hay = `${rx.id} ${doc.name} ${doc.specialty} ${medsText}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <article class="card prescription-card">
          <p class="medication-dosage">No prescriptions match your search.</p>
        </article>
      `;
      return;
    }

    gridEl.innerHTML = filtered
      .map((rx) => {
        const doc = getDoctorById(data, rx.doctorId);
        if (!doc) return "";

        const statusClass =
          rx.status === "active" ? "status-confirmed" : "status-completed";
        const statusLabel =
          rx.status.charAt(0).toUpperCase() + rx.status.slice(1);
        const convId = getConversationIdForDoctor(doc.id);

        const medsHtml = (rx.medications || [])
          .map(
            (med) => `
            <li class="medication-item">
              <span class="medication-name">${escapeHtml(med.name)}</span>
              <span class="medication-dosage">${escapeHtml(med.dosage)}</span>
            </li>
          `
          )
          .join("");

        return `
          <article class="card prescription-card" data-rx-id="${escapeHtml(rx.id)}">
            <div class="prescription-header">
              <div class="doctor-info">
                <img
                  src="${escapeHtml(doc.avatar)}"
                  alt="${escapeHtml(doc.name)}"
                  class="doctor-pic"
                />
                <div class="doctor-main-info">
                  <h2 class="doctor-name">${escapeHtml(doc.name)}</h2>
                  <p class="doctor-speciality">${escapeHtml(doc.specialty)}</p>
                </div>
              </div>
              <div class="prescription-meta">
                <span class="prescription-ref">${escapeHtml(rx.id)}</span>
                <span class="prescription-date">${formatDateDMY(rx.date)}</span>
                <span class="status-badge ${statusClass}">${statusLabel}</span>
              </div>
            </div>

            <div class="medications-section">
              <span class="medications-title">Prescribed Medications</span>
              <ul class="medication-list">
                ${medsHtml}
              </ul>
            </div>

            <div class="prescription-actions">
              <a href="chat.html#${escapeHtml(convId)}" class="btn btn-secondary">Ask Doctor</a>
              <button type="button" class="btn btn-primary download-rx-btn" data-rx-id="${escapeHtml(rx.id)}">
                Download PDF
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function printPrescription(rxId) {
    const data = getData();
    const rx = data.prescriptions.find((p) => p.id === rxId);
    if (!rx) return;
    const doc = getDoctorById(data, rx.doctorId);
    const { patient } = data;

    const win = window.open("", "_blank", "width=760,height=650");
    if (!win) {
      showToast(
        "Pop-up blocked. Please allow pop-ups in your browser to save this prescription as PDF.",
        "error"
      );
      return;
    }

    const medsRows = rx.medications
      .map(
        (m) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(m.name)}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(m.dosage)}</td>
        </tr>
      `
      )
      .join("");

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Prescription ${escapeHtml(rx.id)} - Tabibi</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; color: #0f172a; padding: 32px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #146c78; padding-bottom: 16px; margin-bottom: 24px; }
            .brand { font-size: 22px; font-weight: 700; color: #146c78; }
            .meta { text-align: right; font-size: 14px; color: #475569; }
            .grid { display: flex; justify-content: space-between; margin-bottom: 24px; gap: 24px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th { text-align: left; padding: 10px; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; }
            .footer { margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">Tabibi Medical Prescription</div>
            <div class="meta">
              <div><strong>Ref:</strong> ${escapeHtml(rx.id)}</div>
              <div><strong>Date:</strong> ${formatDateDMY(rx.date)}</div>
            </div>
          </div>
          <div class="grid">
            <div>
              <strong>Doctor:</strong><br/>
              ${escapeHtml(doc ? doc.name : "")}<br/>
              ${escapeHtml(doc ? doc.specialty : "")}<br/>
              ${escapeHtml(doc ? doc.address : "")}
            </div>
            <div>
              <strong>Patient:</strong><br/>
              ${escapeHtml(patient.firstName)} ${escapeHtml(patient.lastName)}<br/>
              ID: #${escapeHtml(patient.id)}<br/>
              Blood Type: ${escapeHtml(patient.bloodType)}
            </div>
          </div>
          <h3>Prescribed Medications</h3>
          <table>
            <thead>
              <tr><th>Medication</th><th>Dosage & Instructions</th></tr>
            </thead>
            <tbody>${medsRows}</tbody>
          </table>
          <div class="footer">Generated via Tabibi Patient Portal.</div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
    showToast(`Prescription ${rx.id} is ready to save or print.`, "success");
  }

  gridEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".download-rx-btn");
    if (btn) {
      printPrescription(btn.dataset.rxId);
    }
  });

  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderPrescriptions();
    });
  }
  if (searchInput) searchInput.addEventListener("input", renderPrescriptions);
  if (statusSelect) statusSelect.addEventListener("change", renderPrescriptions);

  renderPrescriptions();
});
