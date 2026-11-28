const avatarForm = document.querySelector(".avatar-form");
const proiflePicInput = avatarForm?.querySelector("#avatar-upload");
proiflePicInput.addEventListener("change", (e) => {
  const file = proiflePicInput.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showError(proiflePicInput, "upload a valid image");
    proiflePicInput.value = "";
    return;
  }
  clearError(proiflePicInput);
  const imageUrl = URL.createObjectURL(file);
  document
    .querySelectorAll(".avatar-preview, .patient-profile-pic")
    .forEach((img) => {
      img.src = imageUrl;
    });
});

const personalForm = document.querySelectorAll(".profile-form")[0];
personalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const firstName = document.querySelector("#first-name");
  const lastName = document.querySelector("#last-name");
  const email = document.querySelector("#email");
  const phoneNumber = document.querySelector("#phone");
  const dateOfBirth = document.querySelector("#dob");
  let isValid = true;
  const nameRegex = /^[A-Za-z\s]{2,}$/;
  if (!firstName.value || !nameRegex.test(firstName.value.trim())) {
    showError(firstName, "Enter a valid first name ( at least 2 letters)");
    isValid = false;
  } else {
    clearError(firstName);
  }
  if (!lastName.value || !nameRegex.test(lastName.value.trim())) {
    showError(lastName, "Enter a valid last name ( at least 2 letters)");
    isValid = false;
  } else {
    clearError(lastName);
  }
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  if (!email.value || !emailRegex.test(email.value.trim())) {
    showError(email, "Enter a vaild email (exampl@email.com)");
    isValid = false;
  } else {
    clearError(email);
  }
  const dzPhoneRegex = /^(?:\+213|0)[567]\d{8}$/;
  if (
    !phoneNumber.value ||
    !dzPhoneRegex.test(phoneNumber.value.replace(/\s+/g, ""))
  ) {
    showError(phoneNumber, "Wrong phone number should be (0xxxxxxxxx)");
    isValid = false;
  } else {
    clearError(phoneNumber);
  }
  if (!dateOfBirth.value || new Date(dateOfBirth.value) >= new Date()) {
    showError(dateOfBirth, "Date should be in the past");
    isValid = false;
  } else {
    clearError(dateOfBirth);
  }
  if (!isValid) return;
  showSaveNotice(personalForm, "Personal information saved");
  document.querySelector(".profile-name").textContent =
    `${firstName.value} ${lastName.value}`;
  document.querySelector("#meta-wilaya").textContent =
    `${document.querySelector("#profile-wilaya").value}`;
});
const medicalForm = document.querySelectorAll(".profile-form")[1];
medicalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const bloodType = document.querySelector("#blood-type");
  const emergencyContact = document.querySelector("#emergency-contact");
  let isValid = true;
  if (!bloodType.value) {
    showError(bloodType, "Please select a blood type");
    isValid = false;
  } else {
    clearError(bloodType);
  }
  const dzPhoneRegex = /^(?:\+213|0)[567]\d{8}$/;
  if (
    !emergencyContact.value ||
    !dzPhoneRegex.test(emergencyContact.value.replace(/\s+/g, ""))
  ) {
    showError(emergencyContact, "Wrong phone number should be (0xxxxxxxxx)");
    isValid = false;
  } else {
    clearError(emergencyContact);
  }
  if (!isValid) return;
  document.querySelector("#meta-blood-type").textContent = `${bloodType.value}`;
  showSaveNotice(medicalForm, "Medical information saved");
});
document
  .querySelectorAll(".profile-form input, .profile-form select")
  .forEach((field) => {
    field.addEventListener("input", () => clearError(field));
  });
