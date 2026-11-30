function injectFeedbackStyles() {
  if (document.getElementById("tabibi-feedback-styles")) return;
  const style = document.createElement("style");
  style.id = "tabibi-feedback-styles";
  style.textContent = `
    .input-error {
      border-color: #dc2626 !important;
      background-color: #fef2f2 !important;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.14) !important;
    }

    .input-success {
      border-color: #16a34a !important;
      box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12) !important;
    }

    .field-error-msg {
      display: block;
      margin-top: 5px;
      font-size: 0.82rem;
      font-weight: 500;
      color: #dc2626;
      line-height: 1.35;
    }

    .form-feedback {
      padding: 11px 14px;
      border-radius: 10px;
      font-size: 0.88rem;
      font-weight: 500;
      line-height: 1.4;
      margin: 14px 0 6px;
      border: 1px solid transparent;
      display: flex;
      align-items: center;
      gap: 8px;
      animation: tabibiFadeIn 0.2s ease-out;
    }

    .form-feedback.is-error {
      background-color: #fef2f2;
      border-color: #fca5a5;
      color: #b91c1c;
    }

    .form-feedback.is-success {
      background-color: #f0fdf4;
      border-color: #86efac;
      color: #15803d;
    }

    .tabibi-toast-container {
      position: fixed;
      top: 84px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 360px;
      width: calc(100% - 40px);
      pointer-events: none;
    }

    .tabibi-toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 13px 16px;
      border-radius: 12px;
      font-size: 0.9rem;
      font-weight: 500;
      line-height: 1.4;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.14);
      border: 1px solid transparent;
      animation: tabibiSlideIn 0.22s ease-out;
    }

    .tabibi-toast.is-success {
      background-color: #f0fdf4;
      border-color: #86efac;
      color: #15803d;
    }

    .tabibi-toast.is-error {
      background-color: #fef2f2;
      border-color: #fca5a5;
      color: #b91c1c;
    }

    .tabibi-toast-close {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 1.2rem;
      line-height: 1;
      cursor: pointer;
      padding: 0 2px;
      opacity: 0.7;
    }

    .tabibi-toast-close:hover {
      opacity: 1;
    }

    .tabibi-confirm-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.52);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 10000;
      animation: tabibiFadeIn 0.18s ease-out;
    }

    .tabibi-confirm-box {
      background: #ffffff;
      border-radius: 16px;
      max-width: 420px;
      width: 100%;
      padding: 24px;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
    }

    .tabibi-confirm-title {
      margin: 0 0 8px;
      font-size: 1.1rem;
      font-weight: 700;
      color: #0f172a;
    }

    .tabibi-confirm-msg {
      margin: 0 0 20px;
      font-size: 0.92rem;
      color: #475569;
      line-height: 1.5;
    }

    .tabibi-confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .tabibi-btn-danger {
      background-color: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #ffffff !important;
    }

    .tabibi-btn-danger:hover {
      background-color: #b91c1c !important;
      border-color: #b91c1c !important;
    }

    @keyframes tabibiFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes tabibiSlideIn {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);
}

function getFieldContainer(inputEl) {
  return (
    inputEl.closest(".form-field, .form-group") ||
    inputEl.parentElement
  );
}

function showFieldError(inputEl, message) {
  if (!inputEl) return;
  inputEl.classList.remove("input-success");
  inputEl.classList.add("input-error");
  inputEl.setAttribute("aria-invalid", "true");

  const container = getFieldContainer(inputEl);
  if (!container) return;

  let msgEl = container.querySelector(".field-error-msg");
  if (!msgEl) {
    msgEl = document.createElement("span");
    msgEl.className = "field-error-msg";
    msgEl.setAttribute("role", "alert");
    container.appendChild(msgEl);
  }
  msgEl.textContent = message;
}

function markFieldValid(inputEl) {
  if (!inputEl) return;
  clearFieldError(inputEl);
  inputEl.classList.add("input-success");
}

function clearFieldError(inputEl) {
  if (!inputEl) return;
  inputEl.classList.remove("input-error", "input-success");
  inputEl.removeAttribute("aria-invalid");

  const container = getFieldContainer(inputEl);
  if (!container) return;
  const msgEl = container.querySelector(".field-error-msg");
  if (msgEl) msgEl.remove();
}

function clearFormFeedback(containerEl) {
  if (!containerEl) return;
  containerEl.querySelectorAll(".form-feedback").forEach((el) => el.remove());
}

function clearFormErrors(formEl) {
  if (!formEl) return;
  formEl.querySelectorAll("input, select, textarea").forEach((field) => {
    clearFieldError(field);
  });
  formEl.querySelectorAll(".field-error-msg").forEach((el) => el.remove());
  clearFormFeedback(formEl);
}

function showFormFeedback(containerEl, message, type = "success", autoHideMs = 0) {
  if (!containerEl) return;
  clearFormFeedback(containerEl);

  const banner = document.createElement("div");
  banner.className = `form-feedback ${type === "error" ? "is-error" : "is-success"}`;
  banner.setAttribute("role", type === "error" ? "alert" : "status");
  banner.textContent = message;

  const actionsEl = containerEl.querySelector(".form-actions, .modal-actions");
  if (actionsEl && actionsEl.parentElement === containerEl) {
    containerEl.insertBefore(banner, actionsEl);
  } else {
    containerEl.appendChild(banner);
  }

  if (autoHideMs > 0) {
    setTimeout(() => {
      if (banner.parentElement) banner.remove();
    }, autoHideMs);
  }
}

function attachLiveValidationClear(formEl) {
  if (!formEl || formEl.dataset.liveClearAttached) return;
  formEl.dataset.liveClearAttached = "true";

  const handleClear = (e) => {
    const target = e.target;
    if (target && target.matches("input, select, textarea")) {
      clearFieldError(target);
      const errBanner = formEl.querySelector(".form-feedback.is-error");
      if (errBanner && !formEl.querySelector(".input-error")) {
        errBanner.remove();
      }
    }
  };

  formEl.addEventListener("input", handleClear);
  formEl.addEventListener("change", handleClear);
}

function showToast(message, type = "success", duration = 3800) {
  injectFeedbackStyles();
  let container = document.querySelector(".tabibi-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "tabibi-toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `tabibi-toast ${type === "error" ? "is-error" : "is-success"}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const textSpan = document.createElement("span");
  textSpan.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "tabibi-toast-close";
  closeBtn.setAttribute("aria-label", "Dismiss notification");
  closeBtn.innerHTML = "&times;";

  const removeToast = () => {
    if (toast.parentElement) toast.remove();
  };

  closeBtn.addEventListener("click", removeToast);
  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(removeToast, duration);
  }
}

function showConfirmDialog({
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
  onConfirm = null,
}) {
  injectFeedbackStyles();
  const existing = document.querySelector(".tabibi-confirm-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.className = "tabibi-confirm-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  overlay.innerHTML = `
    <div class="tabibi-confirm-box">
      <h3 class="tabibi-confirm-title">${escapeHtml(title)}</h3>
      <p class="tabibi-confirm-msg">${escapeHtml(message)}</p>
      <div class="tabibi-confirm-actions">
        <button type="button" class="btn btn-secondary tabibi-confirm-cancel">${escapeHtml(cancelText)}</button>
        <button type="button" class="btn btn-primary ${danger ? "tabibi-btn-danger" : ""} tabibi-confirm-ok">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;

  const closeDialog = () => {
    overlay.remove();
    document.removeEventListener("keydown", onEsc);
  };

  const onEsc = (e) => {
    if (e.key === "Escape") closeDialog();
  };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDialog();
  });

  overlay
    .querySelector(".tabibi-confirm-cancel")
    .addEventListener("click", closeDialog);

  overlay.querySelector(".tabibi-confirm-ok").addEventListener("click", () => {
    closeDialog();
    if (typeof onConfirm === "function") onConfirm();
  });

  document.addEventListener("keydown", onEsc);
  document.body.appendChild(overlay);
}

function isValidName(value) {
  return /^[a-zA-ZÀ-ÿ'\-\s]{2,50}$/.test(value.trim());
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

function isValidPhone(value) {
  const cleaned = value.trim();
  if (!/^[+\d\s()-]{9,20}$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15;
}

function syncPatientHeader() {
  if (typeof getData !== "function") return;
  const { patient } = getData();
  if (!patient) return;

  const fullName = `${patient.firstName} ${patient.lastName}`.trim();

  document.querySelectorAll(".patient-username").forEach((el) => {
    el.textContent = fullName;
  });

  document.querySelectorAll(".patient-profile-pic").forEach((img) => {
    if (patient.avatar) {
      img.src = patient.avatar;
    }
    img.alt = `${fullName} profile picture`;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  injectFeedbackStyles();
  syncPatientHeader();

  document
    .querySelectorAll(".patient-logout-lnk, .sidebar-footer a")
    .forEach((link) => {
      link.addEventListener("click", (e) => {
        if (typeof clearCurrentUser === "function") {
          clearCurrentUser();
        }
        const href = link.getAttribute("href");
        if (!href || href === "#") {
          e.preventDefault();
          window.location.href = "../../index.html";
        }
      });
    });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const toggle = document.querySelector("#sidebar-toggle");
      if (toggle && toggle.checked) {
        toggle.checked = false;
      }
      if (window.location.hash && window.location.hash.includes("modal")) {
        window.location.hash = "";
      }
    }
  });
});
