// Dashboard: demo version. Doctors and statuses come from doctors.js; notifications come from notifications-data.js; the rest is placeholder.
// When you have a backend, replace these arrays with data fetched from your API.

const stats = [
    { label: "Total patients", value: "1,105", change: "↑ 1.5%", note: "20 more than yesterday" },
    { label: "Appointments",   value: "145",   change: "↑ 1.5%", note: "20 more than yesterday" },
    { label: "Invoices",       value: "347",   change: "↑ 1.5%", note: "20 more than yesterday" },
    { label: "Staff on duty",  value: "24",    change: "↑ 1.5%", note: "20 more than yesterday" }
];

// How many items the dashboard shows in each list.
const DASHBOARD_ITEMS = 5;

function renderStats() {
    const container = document.getElementById("stats");

    stats.forEach(stat => {
        const card = el("article", "card1");
        const number = el("p", "card1-number", stat.value + " ");
        number.append(el("span", "badge", stat.change));

        card.append(
            el("p", "card1-label", stat.label),
            number,
            el("p", "card1-note", stat.note)
        );
        container.append(card);
    });
}

function renderRequests() {
    const list = document.getElementById("doctors-list");

    // First 5 requests, with their current status (doctors.js).
    getAllDoctors().slice(0, DASHBOARD_ITEMS).forEach(request => {
        const link = el("a", "doctor-link");
        link.href = "doctor-profile.html?id=" + request.id;

        const person = el("div", "person");
        person.append(el("p", "name", request.name), el("p", "spec", request.spec));

        link.append(person, el("span", "status status-" + request.status, statusLabels[request.status]));

        const item = el("li", "Doctors");
        item.append(link);
        list.append(item);
    });
}

function renderAlerts() {
    const list = document.getElementById("alerts-list");

    // First 5 notifications (notifications-data.js), newest first.
    notifications.slice(0, DASHBOARD_ITEMS).forEach(notification => {
        list.append(buildNotificationItem(notification));
    });
}

renderStats();
renderRequests();
renderAlerts();
