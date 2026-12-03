document.addEventListener("DOMContentLoaded", () => {
  const avatarPreview = document.querySelector(".avatar-preview");
  const profileNameEl = document.querySelector(".profile-name");
  const avatarForm = document.querySelector(".avatar-form");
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

  const VALID_BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
  const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

  if (personalForm) {
    personalForm.noValidate = true;
    attachLiveValidationClear(personalForm);
  }

  if (medicalForm) {
    medicalForm.noValidate = true;
    attachLiveValidationClear(medicalForm);
  }

  /* Scales an image down (max side `max` px) so it fits comfortably in
   * localStorage. SVGs and small images are kept as they are. */
  function shrinkImage(dataUrl, max) {
    return new Promise((resolve, reject) => {
      if (/^data:image\/svg/.test(dataUrl)) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  }

  function loadProfile() {
    const { patient } = getData();
    if (!patient) return;

    const fullName = `${patient.firstName} ${patient.lastName}`.trim();

    if (avatarPreview) {
      avatarPreview.src = patient.avatar || DEFAULT_AVATAR;
      avatarPreview.alt = fullName;
    }
    if (profileNameEl) profileNameEl.textContent = fullName;
    if (metaValues[0]) metaValues[0].textContent = `#${patient.id}`;
    if (metaWilaya) metaWilaya.textContent = patient.wilaya || "—";
    if (metaBloodType) metaBloodType.textContent = patient.bloodType || "—";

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
      if (avatarForm) clearFormFeedback(avatarForm);

      const file = avatarUpload.files && avatarUpload.files[0];
      if (!file) return;

      if (!file.type || !file.type.startsWith("image/")) {
        if (avatarForm) {
          showFormFeedback(
            avatarForm,
            "Please select a valid image file (JPG, PNG, WEBP, or SVG).",
            "error"
          );
        }
        showToast("Invalid file type. Please choose an image.", "error");
        avatarUpload.value = "";
        return;
      }

      if (file.size > MAX_AVATAR_BYTES) {
        if (avatarForm) {
          showFormFeedback(
            avatarForm,
            "Image is too large. Please choose a photo under 2 MB.",
            "error"
          );
        }
        showToast("Photo exceeds the 2 MB size limit.", "error");
        avatarUpload.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        shrinkImage(reader.result, 256)
          .then((avatarUrl) => {
            // Stored once, on this patient's own profile (keyed by user ID).
            // Doctors read it live from there, so no copies to keep in sync.
            const data = getData();
            data.patient.avatar = avatarUrl;

            if (!saveData(data)) {
              if (avatarForm) {
                showFormFeedback(
                  avatarForm,
                  "Browser storage is full. Try a smaller image.",
                  "error"
                );
              }
              showToast("Could not save photo: storage limit exceeded.", "error");
              return;
            }

            loadProfile();
            if (typeof syncPatientHeader === "function") {
              syncPatientHeader();
            }
            if (avatarForm) {
              showFormFeedback(avatarForm, "Profile photo updated.", "success", 3500);
            }
            showToast("Profile photo updated successfully.", "success");
          })
          .catch(() => {
            if (avatarForm) {
              showFormFeedback(avatarForm, "Failed to read the selected image file.", "error");
            }
            showToast("Could not read image file.", "error");
          })
          .finally(() => {
            avatarUpload.value = "";
          });
      };

      reader.onerror = () => {
        if (avatarForm) {
          showFormFeedback(
            avatarForm,
            "Failed to read the selected image file.",
            "error"
          );
        }
        showToast("Could not read image file.", "error");
      };

      reader.readAsDataURL(file);
    });
  }

  if (personalForm) {
    personalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearFormErrors(personalForm);

      const firstName = (firstNameInput ? firstNameInput.value : "").trim();
      const lastName = (lastNameInput ? lastNameInput.value : "").trim();
      const email = (emailInput ? emailInput.value : "").trim();
      const phone = (phoneInput ? phoneInput.value : "").trim();
      const dob = dobInput ? dobInput.value.trim() : "";
      const wilaya = wilayaSelect ? wilayaSelect.value.trim() : "";

      let isValid = true;

      if (!firstName) {
        showFieldError(firstNameInput, "First name is required.");
        isValid = false;
      } else if (!isValidName(firstName)) {
        showFieldError(
          firstNameInput,
          "Enter a valid first name (at least 2 letters, no numbers)."
        );
        isValid = false;
      } else {
        markFieldValid(firstNameInput);
      }

      if (!lastName) {
        showFieldError(lastNameInput, "Last name is required.");
        isValid = false;
      } else if (!isValidName(lastName)) {
        showFieldError(
          lastNameInput,
          "Enter a valid last name (at least 2 letters, no numbers)."
        );
        isValid = false;
      } else {
        markFieldValid(lastNameInput);
      }

      if (!email) {
        showFieldError(emailInput, "Email address is required.");
        isValid = false;
      } else if (!isValidEmail(email)) {
        showFieldError(emailInput, "Please enter a valid email address.");
        isValid = false;
      } else {
        markFieldValid(emailInput);
      }

      if (!phone) {
        showFieldError(phoneInput, "Phone number is required.");
        isValid = false;
      } else if (!isValidPhone(phone)) {
        showFieldError(
          phoneInput,
          "Enter a valid phone number (e.g. +213 550 12 34 56)."
        );
        isValid = false;
      } else {
        markFieldValid(phoneInput);
      }

      const todayIso = getTodayISO();
      if (!dob) {
        showFieldError(dobInput, "Date of birth is required.");
        isValid = false;
      } else if (dob >= todayIso) {
        showFieldError(dobInput, "Date of birth must be in the past.");
        isValid = false;
      } else if (dob < "1900-01-01") {
        showFieldError(dobInput, "Please enter a realistic date of birth.");
        isValid = false;
      } else {
        markFieldValid(dobInput);
      }

      if (!wilaya) {
        showFieldError(wilayaSelect, "Please select your wilaya.");
        isValid = false;
      } else {
        markFieldValid(wilayaSelect);
      }

      if (!isValid) {
        showFormFeedback(
          personalForm,
          "Please fix the highlighted errors before saving your personal information.",
          "error"
        );
        return;
      }

      // The email is also the login: keep the account in step, and never
      // take an email that belongs to another account.
      const session = TABIBI_AUTH.current();
      const owner = TABIBI_AUTH.findUserByEmail(email);
      if (owner && session && owner.id !== session.id) {
        showFieldError(emailInput, "This email is already used by another account.");
        showFormFeedback(
          personalForm,
          "Please fix the highlighted errors before saving your personal information.",
          "error"
        );
        return;
      }

      const data = getData();
      data.patient.firstName = firstName;
      data.patient.lastName = lastName;
      data.patient.email = email;
      data.patient.phone = phone;
      data.patient.dob = dob;
      data.patient.wilaya = wilaya;

      if (!saveData(data)) {
        showFormFeedback(
          personalForm,
          "Could not save changes because browser storage is full.",
          "error"
        );
        return;
      }

      if (session) {
        TABIBI_AUTH.updateUser(session.id, {
          firstName,
          lastName,
          email: email.toLowerCase(),
        });
        const sess = TABIBI_AUTH.getSession();
        if (sess) {
          sess.firstName = firstName;
          sess.lastName = lastName;
          sess.name = `${firstName} ${lastName}`;
          sess.email = email.toLowerCase();
          setCurrentUser(sess);
        }
      }

      loadProfile();
      if (typeof syncPatientHeader === "function") {
        syncPatientHeader();
      }
      showFormFeedback(
        personalForm,
        "Personal information updated successfully.",
        "success",
        4500
      );
      showToast("Personal information saved.", "success");
    });
  }

  if (medicalForm) {
    medicalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearFormErrors(medicalForm);

      const bloodType = bloodTypeSelect ? bloodTypeSelect.value.trim() : "";
      const emergencyContact = (emergencyInput ? emergencyInput.value : "").trim();
      const allergies = (allergiesInput ? allergiesInput.value : "").trim();

      let isValid = true;

      if (!VALID_BLOOD_TYPES.includes(bloodType)) {
        showFieldError(bloodTypeSelect, "Please select a valid blood type.");
        isValid = false;
      } else {
        markFieldValid(bloodTypeSelect);
      }

      if (!emergencyContact) {
        showFieldError(emergencyInput, "Emergency contact phone is required.");
        isValid = false;
      } else if (!isValidPhone(emergencyContact)) {
        showFieldError(
          emergencyInput,
          "Enter a valid emergency phone number (at least 9 digits)."
        );
        isValid = false;
      } else {
        markFieldValid(emergencyInput);
      }

      if (allergies.length > 250) {
        showFieldError(
          allergiesInput,
          "Allergies / conditions text must be 250 characters or fewer."
        );
        isValid = false;
      } else {
        markFieldValid(allergiesInput);
      }

      if (!isValid) {
        showFormFeedback(
          medicalForm,
          "Please fix the highlighted errors before updating medical information.",
          "error"
        );
        return;
      }

      const data = getData();
      data.patient.bloodType = bloodType;
      data.patient.emergencyContact = emergencyContact;
      data.patient.allergies = allergies || "None reported";

      if (!saveData(data)) {
        showFormFeedback(
          medicalForm,
          "Could not save medical information because browser storage is full.",
          "error"
        );
        return;
      }

      loadProfile();
      showFormFeedback(
        medicalForm,
        "Medical information updated successfully.",
        "success",
        4500
      );
      showToast("Medical information updated.", "success");
    });
  }

  loadProfile();
});
