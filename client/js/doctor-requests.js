// Doctor requests page. Data and accept/reject logic come from doctors.js.

const list = document.getElementById("requests-list");
const message = document.getElementById("request-message");

function showMessage(text, ok) {
    message.textContent = text;
    message.className = "form-message " + (ok ? "success" : "error");
}

async function decide(doctor, decision) {
    if (decision === "rejected" && !(await confirmReject(doctor.name))) return;

    if (decideRequest(doctor.id, decision)) {
        showMessage(doctor.name + (decision === "confirmed" ? " was accepted." : " was rejected."), true);
    } else {
        showMessage("This request was already answered.", false);
    }
    render();
}

function actionButton(label, className, onClick) {
    const button = el("button", "btn " + className, label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
}

function render() {
    list.replaceChildren();

    getAllDoctors().forEach(doctor => {
        const link = el("a", "", doctor.name);
        link.href = "doctor-profile.html?id=" + doctor.id;

        const person = el("div", "person");
        const name = el("p", "name");
        name.append(link);
        person.append(name, el("p", "spec", doctor.spec));

        const row = el("div", "doctor-row");
        makeClickable(row, link.href);
        row.append(person, el("span", "status status-" + doctor.status, statusLabels[doctor.status]));

        if (doctor.status === "waiting") {
            const actions = el("div", "request-actions");
            actions.append(
                actionButton("Accept", "btn-accept", () => decide(doctor, "confirmed")),
                actionButton("Reject", "btn-reject", () => decide(doctor, "rejected"))
            );
            row.append(actions);
        }

        const item = el("li", "Doctors");
        item.append(row);
        list.append(item);
    });

    const counts = countByStatus();
    document.getElementById("count-total").textContent = counts.total;
    document.getElementById("count-waiting").textContent = counts.waiting;
    document.getElementById("count-confirmed").textContent = counts.confirmed;
    document.getElementById("count-rejected").textContent = counts.rejected;
}

render();

// If a request is answered in another tab, update this page too.
window.addEventListener("storage", render);
