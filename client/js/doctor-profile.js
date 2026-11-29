// Doctor profile page. Data and accept/reject logic come from doctors.js.

const id = new URLSearchParams(window.location.search).get("id");
const doc = id !== null && Object.hasOwn(doctors, id) ? doctors[id] : null;

function showMessage(text, ok) {
    const message = document.getElementById("decision-message");
    message.textContent = text;
    message.className = "form-message " + (ok ? "success" : "error");
}

function refreshStatus() {
    const status = getStatus(id);
    const badge = document.getElementById("doc-status");
    badge.textContent = statusLabels[status];
    badge.className = "status status-" + status;
    // Accept / Reject are only available while the request is waiting.
    document.getElementById("doc-actions").hidden = status !== "waiting";
}

async function decide(decision) {
    if (decision === "rejected" && !(await confirmReject(doc.name))) return;

    if (decideRequest(id, decision)) {
        showMessage(doc.name + (decision === "confirmed" ? " was accepted." : " was rejected."), true);
    } else {
        showMessage("This request was already answered.", false);
    }
    refreshStatus();
}

if (!doc) {
    document.getElementById("profile").hidden = true;
    document.getElementById("not-found").hidden = false;
} else {
    document.title = doc.name + " - Doctor profile";
    document.getElementById("avatar").textContent =
        doc.name.replace("Dr. ", "").split(" ").map(w => w[0]).join("");
    document.getElementById("doc-name").textContent = doc.name;
    document.getElementById("doc-spec").textContent = doc.spec;
    document.getElementById("doc-about").textContent = doc.about;
    document.getElementById("doc-email").textContent = doc.email;
    document.getElementById("doc-phone").textContent = doc.phone;
    document.getElementById("doc-wilaya").textContent = doc.wilaya;
    document.getElementById("doc-license").textContent = doc.license;
    document.getElementById("doc-experience").textContent = doc.experience;
    document.getElementById("doc-date").textContent = doc.date;
    refreshStatus();

    document.getElementById("accept-btn").addEventListener("click", () => decide("confirmed"));
    document.getElementById("reject-btn").addEventListener("click", () => decide("rejected"));

    // If the request is answered in another tab, update this page too.
    window.addEventListener("storage", refreshStatus);
}
