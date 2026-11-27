const avatarInput = document.querySelector("#avatar-upload");
function showError(input, message) {
  //display an error message
  input.classList.add("input-error");
  let errorEl = input.nextElementSibling;
  if (!errorEl || !errorEl.classList.contains("field-error")) {
    errorEl = document.createElement("small");
    errorEl.classList.add("field-error");
    input.insertAdjacentElement("afterend", errorEl);
  }
  errorEl.textContent = message;
}
function clearError(input) {
  //clearing the error messagee
  input.classList.remove("input-error");
  const errorEl = input.nextElementSibling;
  if (errorEl && errorEl.classList.contains("field-error")) {
    errorEl.remove();
  }
}
