/* announcements.js: builds the announcement cards on the homepage from
   ANNOUNCEMENTS (data.js), the clinic's two scheduled awareness sessions.
   Doctors' own announcements stay in their portal and are not shown here.
   Needs data.js loaded first. */
(() => {
  "use strict";

  const container = document.querySelector(".announcements-container");
  if (!container) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  /* "2026-10-24" -> local Date (avoids the timezone shift of new Date("2026-10-24")) */
  function parseDate(text) {
    const [year, month, day] = String(text || "").split("-").map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function locale() {
    return window.TABIBI_I18N ? window.TABIBI_I18N.locale() : "en-GB";
  }

  function t(text) {
    return window.TABIBI_I18N ? window.TABIBI_I18N.t(text) : text;
  }

  function dateText(date) {
    return new Intl.DateTimeFormat(locale(), {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }

  function buildEventCard(item) {
    const date = parseDate(item.date);
    const isPast = date < today;

    const card = element("article", "announcement-card" + (isPast ? " is-past" : ""));

    const image = element("img", "announcement-img");
    image.src = item.image;
    image.alt = item.alt || item.title;
    image.loading = "lazy";

    const body = element("div", "announcement-body");
    if (isPast) body.append(element("span", "announcement-tag", t("Past event")));
    const title = element("h3", "", item.title); // translated by i18n.js
    const who = element("p", "", item.speaker + " / " + item.place);
    who.setAttribute("data-i18n-skip", "");
    body.append(title, who, element("p", "", dateText(date) + ", " + item.time));

    card.append(image, body);
    return card;
  }

  function render() {
    const seed = typeof ANNOUNCEMENTS !== "undefined" ? ANNOUNCEMENTS : [];

    // Upcoming sessions (soonest first), then past ones (latest first)
    const upcoming = seed
      .filter((a) => parseDate(a.date) >= today)
      .sort((a, b) => parseDate(a.date) - parseDate(b.date));
    const past = seed
      .filter((a) => parseDate(a.date) < today)
      .sort((a, b) => parseDate(b.date) - parseDate(a.date));

    container.replaceChildren();
    if (upcoming.length + past.length === 0) {
      container.append(element("p", "announcement-empty", t("No announcements at the moment.")));
      return;
    }
    upcoming.concat(past).forEach((item) => container.append(buildEventCard(item)));
  }

  render();
  document.addEventListener("tabibi:language-changed", render);
})();
