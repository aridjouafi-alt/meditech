document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.querySelector(".notifications-list");
  const subNav = document.querySelector(".sub-nav");

  if (!listEl) return;

  document.querySelectorAll(".filter-anchor").forEach((el) => el.remove());

  let activeTab = "all";

  function getTabFromHash() {
    const hash = window.location.hash ? window.location.hash.slice(1) : "";
    const valid = ["all", "unread", "appointments", "prescriptions", "messages"];
    return valid.includes(hash) ? hash : "all";
  }

  function updateTabUI(data) {
    if (!subNav) return;
    const unreadCount = data.notifications.filter((n) => !n.read).length;
    const unreadTab = subNav.querySelector(".tab-unread");
    if (unreadTab) {
      unreadTab.textContent = `Unread (${unreadCount})`;
    }

    subNav.querySelectorAll(".sub-nav-link").forEach((link) => {
      const target = (link.getAttribute("href") || "").replace("#", "");
      link.classList.toggle("active", target === activeTab);
    });
  }

  function renderNotifications() {
    const data = getData();
    updateTabUI(data);

    const filtered = data.notifications.filter((notif) => {
      if (activeTab === "all") return true;
      if (activeTab === "unread") return !notif.read;
      return notif.category === activeTab;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <article class="card notification-card" style="display:flex;">
          <div class="notification-content">
            <div class="notification-body">
              <p class="notification-message">No notifications in this category.</p>
            </div>
          </div>
        </article>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((notif) => {
        const categoryLabel =
          notif.category.charAt(0).toUpperCase() + notif.category.slice(1);
        const btnLabel =
          notif.category === "messages"
            ? "Open Chat"
            : notif.category === "prescriptions"
            ? "View Prescription"
            : "View Details";
        const btnClass = notif.read ? "btn-secondary" : "btn-primary";
        const indicatorHtml = notif.read
          ? `<span class="read-indicator" aria-label="Read"></span>`
          : `<span class="unread-indicator" aria-label="Unread"></span>`;

        return `
          <article
            class="card notification-card ${notif.read ? "" : "notification-unread"} category-${escapeHtml(notif.category)}"
            data-notif-id="${escapeHtml(notif.id)}"
            style="display:flex;"
          >
            <div class="notification-content">
              ${indicatorHtml}
              <div class="notification-body">
                <div class="notification-top">
                  <h2 class="notification-title">${escapeHtml(notif.title)}</h2>
                  <span class="notification-category">${escapeHtml(categoryLabel)}</span>
                </div>
                <p class="notification-message">${escapeHtml(notif.message)}</p>
                <span class="notification-time">${escapeHtml(notif.time)}</span>
              </div>
            </div>
            <div class="notification-actions">
              <a
                href="${escapeHtml(notif.link || "dashboard.html")}"
                class="btn ${btnClass} notif-open-btn"
                data-notif-id="${escapeHtml(notif.id)}"
              >${btnLabel}</a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function markAsRead(notifId) {
    const data = getData();
    const notif = data.notifications.find((n) => n.id === notifId);
    if (notif && !notif.read) {
      notif.read = true;
      saveData(data);
      return true;
    }
    return false;
  }

  if (subNav) {
    subNav.addEventListener("click", (e) => {
      const link = e.target.closest(".sub-nav-link");
      if (!link) return;
      e.preventDefault();
      activeTab = (link.getAttribute("href") || "#all").replace("#", "");
      window.history.replaceState(null, "", `#${activeTab}`);
      renderNotifications();
    });
  }

  listEl.addEventListener("click", (e) => {
    const openBtn = e.target.closest(".notif-open-btn");
    if (openBtn) {
      markAsRead(openBtn.dataset.notifId);
      return;
    }

    const card = e.target.closest(".notification-card");
    if (card && card.dataset.notifId) {
      const changed = markAsRead(card.dataset.notifId);
      renderNotifications();
      if (changed) {
        showToast("Notification marked as read.", "success", 2200);
      }
    }
  });

  window.addEventListener("hashchange", () => {
    activeTab = getTabFromHash();
    renderNotifications();
  });

  activeTab = getTabFromHash();
  renderNotifications();
});
