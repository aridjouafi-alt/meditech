// Notifications page. Data and item rendering come from notifications-data.js.

const list = document.getElementById("notif-list");
const emptyMessage = document.getElementById("notif-empty");
const filterButtons = document.querySelectorAll(".filter-btn");
let currentFilter = "all";

function render() {
    list.replaceChildren();

    const shown = notifications.filter(n => currentFilter === "all" || n.type === currentFilter);
    shown.forEach(n => list.append(buildNotificationItem(n)));
    emptyMessage.hidden = shown.length > 0;

    filterButtons.forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.filter === currentFilter));
    });
}

function renderCounts() {
    document.getElementById("count-all").textContent = notifications.length;
    ["request", "rating", "email"].forEach(type => {
        document.getElementById("count-" + type).textContent =
            notifications.filter(n => n.type === type).length;
    });
}

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;
        render();
    });
});

renderCounts();
render();
