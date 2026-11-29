// Shared by the dashboard and the notifications page.
// Demo data: replace with data from your backend later.
// Three types of notification:
//   request - a doctor sent a new request to join (doctorId matches doctors.js)
//   rating  - a patient rated a doctor after a consultation
//   email   - a new email reached the admin inbox
// Newest first.

const notifications = [
    { type: "request", doctorId: "5", time: "Today, 09:15" },
    { type: "rating",  patient: "Amine Tafer", doctor: "Dr. Naima Idir", rating: 5, comment: "Very clear explanations and a warm welcome.", time: "Today, 08:40" },
    { type: "email",   from: "contact@pharma-supply.dz", subject: "Delivery date for your stock order", time: "Today, 07:55" },
    { type: "request", doctorId: "4", time: "Yesterday, 16:30" },
    { type: "rating",  patient: "Lina Bouzid", doctor: "Dr. Samira Meziane", rating: 4, comment: "", time: "Yesterday, 11:05" },
    { type: "email",   from: "hr@tabibi.dz", subject: "New staff schedule for December", time: "Yesterday, 09:20" },
    { type: "rating",  patient: "Yacine Khelifi", doctor: "Dr. Naima Idir", rating: 2, comment: "I waited too long before the consultation.", time: "27 Nov, 15:10" }
];

const typeLabels = { request: "New request", rating: "Rating", email: "Email" };

// Builds one notification <li> (needs doctors.js for the helper el() and the doctor names).
function buildNotificationItem(notification) {
    const title = el("p");
    const detail = el("span", "alert-detail");
    let profileUrl = null;

    if (notification.type === "request") {
        const doctor = doctors[notification.doctorId];
        const link = el("a", "", doctor.name);
        link.href = "doctor-profile.html?id=" + notification.doctorId;
        profileUrl = link.href;
        title.append(link, " sent a new request");
        detail.textContent = doctor.spec + " · " + doctor.wilaya;
    }

    if (notification.type === "rating") {
        title.textContent = notification.patient + " rated " + notification.doctor;
        const stars = el("span", "stars", "★".repeat(notification.rating) + "☆".repeat(5 - notification.rating));
        stars.setAttribute("aria-label", notification.rating + " out of 5");
        detail.append(stars, " " + notification.rating + "/5");
        if (notification.comment) detail.append(" · " + notification.comment);
    }

    if (notification.type === "email") {
        title.textContent = "New email in your inbox";
        detail.textContent = "From " + notification.from + " · " + notification.subject;
    }

    const body = el("div", "alert-body");
    body.append(title, detail, el("span", "alert-time", notification.time));

    const item = el("li", "alert alert-" + notification.type);
    item.append(body, el("span", "type-tag", typeLabels[notification.type]));
    if (profileUrl) makeClickable(item, profileUrl); // a request opens the doctor's profile
    return item;
}
