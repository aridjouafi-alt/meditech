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
