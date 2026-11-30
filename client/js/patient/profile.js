document.addEventListener("DOMContentLoaded", () => {
  const avatarPreview = document.querySelector(".avatar-preview");
  const profileNameEl = document.querySelector(".profile-name");
  const avatarUpload = document.querySelector("#avatar-upload");
  const metaWilaya = document.querySelector("#meta-wilaya");
  const metaBloodType = document.querySelector("#meta-blood-type");
  const metaValues = document.querySelectorAll(".profile-meta-value");

  const firstNameInput = document.querySelector("#first-name");
  const lastNameInput = document.querySelector("#last-name");
  const emailInput = document.querySelector("#email");
  const phoneInput = document.querySelector("#phone");
  const dobInput = document.querySelector("#dob");
  const wilayaSelect = document.querySelector("#profile-wilaya");

  const bloodTypeSelect = document.querySelector("#blood-type");
  const emergencyInput = document.querySelector("#emergency-contact");
  const allergiesInput = document.querySelector("#allergies");

  const profileForms = document.querySelectorAll(".profile-form");
  const personalForm = profileForms[0] || null;
  const medicalForm = profileForms[1] || null;

  function loadProfile() {
    const { patient } = getData();
    if (!patient) return;

    const fullName = `${patient.firstName} ${patient.lastName}`.trim();

    if (avatarPreview && patient.avatar) {
      avatarPreview.src = patient.avatar;
      avatarPreview.alt = fullName;
    }
    if (profileNameEl) profileNameEl.textContent = fullName;
    if (metaValues[0]) metaValues[0].textContent = `#${patient.id}`;
    if (metaWilaya) metaWilaya.textContent = patient.wilaya;
    if (metaBloodType) metaBloodType.textContent = patient.bloodType;

    if (firstNameInput) firstNameInput.value = patient.firstName || "";
    if (lastNameInput) lastNameInput.value = patient.lastName || "";
    if (emailInput) emailInput.value = patient.email || "";
    if (phoneInput) phoneInput.value = patient.phone || "";
    if (dobInput) dobInput.value = patient.dob || "";

    if (wilayaSelect && typeof populateWilayaSelect === "function") {
      populateWilayaSelect(wilayaSelect, {
        includeAll: false,
        useNameAsValue: true,
        selectedValue: patient.wilaya,
      });
    } else if (wilayaSelect) {
      wilayaSelect.value = patient.wilaya || "";
    }

    if (bloodTypeSelect) bloodTypeSelect.value = patient.bloodType || "O+";
    if (emergencyInput) emergencyInput.value = patient.emergencyContact || "";
    if (allergiesInput) allergiesInput.value = patient.allergies || "";
  }

  if (avatarUpload) {
    avatarUpload.addEventListener("change", () => {
      const file = avatarUpload.files && avatarUpload.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const data = getData();
        data.patient.avatar = reader.result;
        saveData(data);
        loadProfile();
        if (typeof syncPatientHeader === "function") {
          syncPatientHeader();
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (personalForm) {
    personalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = getData();
      data.patient.firstName = (firstNameInput.value || "").trim() || data.patient.firstName;
      data.patient.lastName = (lastNameInput.value || "").trim() || data.patient.lastName;
      data.patient.email = (emailInput.value || "").trim();
      data.patient.phone = (phoneInput.value || "").trim();
      data.patient.dob = dobInput.value || "";
      data.patient.wilaya = wilayaSelect.value || data.patient.wilaya;

      saveData(data);
      loadProfile();
      if (typeof syncPatientHeader === "function") {
        syncPatientHeader();
      }
      alert("Personal information updated successfully.");
    });
  }

  if (medicalForm) {
    medicalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = getData();
      data.patient.bloodType = bloodTypeSelect.value || data.patient.bloodType;
      data.patient.emergencyContact = (emergencyInput.value || "").trim();
      data.patient.allergies = (allergiesInput.value || "").trim() || "None reported";

      saveData(data);
      loadProfile();
      alert("Medical information updated successfully.");
    });
  }

  loadProfile();
});
