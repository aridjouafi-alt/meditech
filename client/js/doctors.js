const doctors = {
    1: { name: "Dr. Robert Brown",    spec: "Cardiology", status: "confirmed", email: "robert.brown@example.com",    phone: "0550 11 22 33", wilaya: "Algiers",     license: "DZ-CAR-0147", experience: "12 years", date: "22 Nov 2026", about: "Cardiologist focused on heart disease prevention, hypertension follow-up and cardiac rehabilitation." },
    2: { name: "Dr. Swati Jain",      spec: "Cardiology", status: "rejected",  email: "swati.jain@example.com",      phone: "0551 22 33 44", wilaya: "Oran",        license: "DZ-CAR-0231", experience: "6 years",  date: "20 Nov 2026", about: "Cardiologist with experience in echocardiography and outpatient consultations." },
    3: { name: "Dr. Youth Patel",     spec: "Cardiology", status: "waiting",   email: "youth.patel@example.com",     phone: "0552 33 44 55", wilaya: "Blida",       license: "DZ-CAR-0318", experience: "9 years",  date: "27 Nov 2026", about: "Cardiologist interested in preventive care and long-term patient follow-up." },
    4: { name: "Dr. Maxim Krestover", spec: "Cardiology", status: "waiting",   email: "maxim.krestover@example.com", phone: "0553 44 55 66", wilaya: "Algiers",     license: "DZ-CAR-0402", experience: "15 years", date: "28 Nov 2026", about: "Senior cardiologist with experience in emergency cardiology and ECG interpretation." },
    5: { name: "Dr. Amina Benali",    spec: "Pediatrics", status: "waiting",   email: "amina.benali@example.com",    phone: "0554 55 66 77", wilaya: "Tizi Ouzou",  license: "DZ-PED-0089", experience: "8 years",  date: "28 Nov 2026", about: "Pediatrician dedicated to child nutrition, infant development and vaccination programs." },
    6: { name: "Dr. Karim Messaoudi", spec: "Neurology",  status: "confirmed", email: "karim.messaoudi@example.com", phone: "0555 66 77 88", wilaya: "Constantine", license: "DZ-NEU-0056", experience: "11 years", date: "18 Nov 2026", about: "Neurologist treating migraines, epilepsy and sleep disorders." }
};

const statusLabels = { confirmed: "Confirmed", rejected: "Rejected", waiting: "Waiting" };
const STATUS_KEY = "doctorStatuses";

function loadDecisions() {
    try {
        return JSON.parse(localStorage.getItem(STATUS_KEY)) || {};
    } catch {
        return {};
    }
}

// Current status = the saved decision if there is one, otherwise the starting status.
// A saved decision only counts for the doctor it was made for (same license number),
// so a NEW doctor that reuses an old id never inherits an old "rejected" or "confirmed".
function getStatus(id) {
    const saved = loadDecisions()[id];
    if (saved && saved.license === doctors[id].license) return saved.status;
    return doctors[id].status;
}

// Accept ("confirmed") or reject ("rejected") a request.
// Rule: only a request that is still "waiting" can be answered, and only once.
// Returns true if the decision was saved.
function decideRequest(id, decision) {
    if (!Object.hasOwn(doctors, id)) return false;
    if (decision !== "confirmed" && decision !== "rejected") return false;
    if (getStatus(id) !== "waiting") return false;

    const decisions = loadDecisions();
    decisions[id] = { status: decision, license: doctors[id].license };
    try {
        localStorage.setItem(STATUS_KEY, JSON.stringify(decisions));
        return true;
    } catch {
        return false;
    }
}

// All doctors as a list, each with its current status.
function getAllDoctors() {
    return Object.keys(doctors).map(id => ({ id, ...doctors[id], status: getStatus(id) }));
}

function countByStatus() {
    const counts = { total: 0, waiting: 0, confirmed: 0, rejected: 0 };
    getAllDoctors().forEach(doctor => {
        counts.total++;
        counts[doctor.status]++;
    });
    return counts;
}

// Small helper: create an element with a class and text (textContent keeps it safe).
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// Small confirmation window ("Are you sure you want to reject?").
// Returns a promise: true if the admin clicks Reject, false for Cancel, Esc or a click outside.
function confirmReject(doctorName) {
    return new Promise(resolve => {
        const dialog = el("dialog", "confirm-dialog");
        dialog.setAttribute("aria-labelledby", "confirm-title");

        const title = el("h2", "", "Reject this request?");
        title.id = "confirm-title";

        const cancel = el("button", "btn btn-cancel", "Cancel");
        cancel.type = "button";
        cancel.autofocus = true; // the safe choice is focused first

        const reject = el("button", "btn btn-danger", "Reject");
        reject.type = "button";

        const actions = el("div", "confirm-actions");
        actions.append(cancel, reject);

        dialog.append(title, el("p", "", doctorName + "'s request will be rejected. This can't be undone."), actions);

        let answer = false;
        cancel.addEventListener("click", () => dialog.close());
        reject.addEventListener("click", () => { answer = true; dialog.close(); });
        dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); }); // click outside
        dialog.addEventListener("close", () => { dialog.remove(); resolve(answer); });

        document.body.append(dialog);
        dialog.showModal();
    });
}

// Make a whole row/card open a page when clicked (links and buttons inside keep their own action).
function makeClickable(element, url) {
    element.classList.add("clickable");
    element.addEventListener("click", event => {
        if (event.target.closest("a, button")) return;
        openPage(url);
    });
}

function openPage(url) {
    window.location.href = url;
}
