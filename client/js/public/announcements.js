/* announcements.js: builds the announcement cards from ANNOUNCEMENTS (data.js).
   Needs data.js loaded first. */
(() => {
  "use strict";

  const container = document.querySelector(".announcements-container");
  if (!container || typeof ANNOUNCEMENTS === "undefined") return;

  const formatter = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  /* "2026-10-24" -> local Date (avoids the timezone shift of new Date("2026-10-24")) */
  function parseDate(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function buildCard(item) {
    const date = parseDate(item.date);
    const isPast = date < today;

    const card = element("article", "announcement-card" + (isPast ? " is-past" : ""));

    const image = element("img", "announcement-img");
    image.src = item.image;
    image.alt = item.alt || item.title;
    image.loading = "lazy";

    const body = element("div", "announcement-body");
    if (isPast) body.append(element("span", "announcement-tag", "Past event"));
    body.append(
      element("h3", "", item.title),
      element("p", "", item.speaker + " / " + item.place),
      element("p", "", formatter.format(date) + ", " + item.time)
    );

    card.append(image, body);
    return card;
  }

  /* Upcoming events first (soonest first), then past events (latest first) */
  const upcoming = ANNOUNCEMENTS
    .filter((a) => parseDate(a.date) >= today)
    .sort((a, b) => parseDate(a.date) - parseDate(b.date));
  const past = ANNOUNCEMENTS
    .filter((a) => parseDate(a.date) < today)
    .sort((a, b) => parseDate(b.date) - parseDate(a.date));

  const sorted = upcoming.concat(past);

  container.replaceChildren();
  if (sorted.length === 0) {
    container.append(element("p", "announcement-empty", "No announcements at the moment."));
  } else {
    sorted.forEach((item) => container.append(buildCard(item)));
  }
})();