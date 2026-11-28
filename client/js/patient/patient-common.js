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
function showSaveNotice(form, message) {
  const actions = form.querySelector(".form-actions");
  if (!actions) return;
  let notice = actions.querySelector(".save-notice");
  if (!notice) {
    notice = document.createElement("span");
    notice.classList.add("save-notice");
    actions.append(notice);
  }
  notice.textContent = message;
  clearTimeout(notice.timeId);
  notice.timeId = setTimeout(() => notice.remove(), 3000);
}
function fillWilayas() {
  const selects = document.querySelectorAll("#profile-wilaya, #wilaya");
  if (!selects) return;
  selects.forEach((select) => {
    if(!select) return;
    wilayas.forEach(({ code, name }) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = `${code} - ${name}`;
      select.append(option);
    });
  });
}
fillWilayas();