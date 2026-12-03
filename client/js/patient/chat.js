document.addEventListener("DOMContentLoaded", () => {
  const chatLayout = document.querySelector(".chat-layout");
  const convListEl = document.querySelector(".conversations-list");
  const searchInput = document.querySelector(".sidebar-search-input");

  if (!chatLayout || !convListEl) return;

  chatLayout
    .querySelectorAll(".chat-thread, .thread-anchor")
    .forEach((el) => el.remove());

  const threadEl = document.createElement("section");
  threadEl.className = "chat-thread";
  threadEl.style.display = "flex";
  chatLayout.appendChild(threadEl);

  let activeConvId = null;

  /* "Message Doctor" links point to conversation-<doctor>; open a new
   * conversation with that doctor when none exists yet. */
  function ensureConversationFromHash(data, hashId) {
    if (!hashId || data.conversations.some((c) => c.id === hashId)) return data;
    const doc = data.doctors.find((d) => getConversationIdForDoctor(d.id) === hashId);
    if (!doc) return data;
    data.conversations.unshift({
      id: hashId,
      patientId: data.patient.id,
      doctorId: doc.id,
      unreadCount: 0,
      lastTime: "",
      messages: [],
    });
    saveData(data);
    return getData();
  }

  function resolveActiveConvId(data) {
    const hashId = window.location.hash ? window.location.hash.slice(1) : "";
    if (hashId && data.conversations.some((c) => c.id === hashId)) {
      return hashId;
    }
    if (activeConvId && data.conversations.some((c) => c.id === activeConvId)) {
      return activeConvId;
    }
    return data.conversations[0] ? data.conversations[0].id : null;
  }

  function markConversationRead(data, convId) {
    const conv = data.conversations.find((c) => c.id === convId);
    if (conv && conv.unreadCount > 0) {
      conv.unreadCount = 0;
      saveData(data);
    }
  }

  function renderSidebar(data) {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();

    const filtered = data.conversations.filter((conv) => {
      const doc = getDoctorById(data, conv.doctorId);
      if (!doc) return false;
      if (!query) return true;
      return `${doc.name} ${doc.specialty}`.toLowerCase().includes(query);
    });

    if (filtered.length === 0) {
      convListEl.innerHTML = `<li style="padding:1rem;color:#64748b;">No conversations found.</li>`;
      return;
    }

    convListEl.innerHTML = filtered
      .map((conv) => {
        const doc = getDoctorById(data, conv.doctorId);
        if (!doc) return "";
        const lastMsg =
          conv.messages.length > 0
            ? conv.messages[conv.messages.length - 1].text
            : "No messages yet";
        const isActive = conv.id === activeConvId;

        return `
          <li>
            <a
              href="#${escapeHtml(conv.id)}"
              class="conversation-item ${isActive ? "active" : ""}"
              data-conv-id="${escapeHtml(conv.id)}"
              style="${isActive ? "background-color: rgba(20, 108, 120, 0.08);" : ""}"
            >
              <img
                src="${escapeHtml(doc.avatar)}"
                alt="${escapeHtml(doc.name)}"
                class="conversation-avatar"
              />
              <div class="conversation-info">
                <div class="conversation-top">
                  <span class="conversation-doctor">${escapeHtml(doc.name)}</span>
                  <span class="conversation-time">${escapeHtml(conv.lastTime)}</span>
                </div>
                <span class="conversation-speciality">${escapeHtml(doc.specialty)}</span>
                <div class="conversation-bottom">
                  <span class="conversation-preview">${escapeHtml(lastMsg)}</span>
                  ${
                    conv.unreadCount > 0
                      ? `<span class="unread-badge">${conv.unreadCount}</span>`
                      : ""
                  }
                </div>
              </div>
            </a>
          </li>
        `;
      })
      .join("");
  }

  function renderThread(data) {
    const conv = data.conversations.find((c) => c.id === activeConvId);
    const doc = conv ? getDoctorById(data, conv.doctorId) : null;

    if (!conv || !doc) {
      threadEl.innerHTML = `<div class="chat-messages"><p style="color:#64748b;">Select a conversation to view messages.</p></div>`;
      return;
    }

    threadEl.setAttribute("aria-label", `Chat with ${doc.name}`);

    const hasUpcomingApt = data.appointments.some(
      (a) => a.doctorId === doc.id && a.status !== "cancelled",
    );
    const actionHref = hasUpcomingApt
      ? "appointments.html"
      : "find-doctors.html";
    const actionText = hasUpcomingApt ? "View Appointment" : "Book Follow-up";

    const messagesHtml = conv.messages
      .map((msg) => {
        const rowClass =
          msg.sender === "patient" ? "message-sent" : "message-received";
        return `
          <div class="message-row ${rowClass}">
            <div class="message-bubble">
              <p class="message-text">${escapeHtml(msg.text)}</p>
              <span class="message-time">${escapeHtml(msg.time)}</span>
            </div>
          </div>
        `;
      })
      .join("");

    threadEl.innerHTML = `
      <div class="thread-header">
        <div class="thread-doctor">
          <img
            src="${escapeHtml(doc.avatar)}"
            alt="${escapeHtml(doc.name)}"
            class="thread-avatar"
          />
          <div class="thread-doctor-info">
            <h2 class="thread-doctor-name">${escapeHtml(doc.name)}</h2>
            <span class="thread-doctor-meta">${escapeHtml(doc.specialty)} &bull; ${escapeHtml(doc.wilaya)}</span>
          </div>
        </div>
        <a href="${actionHref}" class="btn btn-secondary">${actionText}</a>
      </div>

      <div class="chat-messages">
        ${messagesHtml}
      </div>

      <form class="chat-composer" action="#" method="post" novalidate>
        <label for="chat-composer-input" class="visually-hidden">Write a message</label>
        <input
          type="text"
          id="chat-composer-input"
          class="composer-input"
          placeholder="Write a message to ${escapeHtml(doc.name)}..."
          autocomplete="off"
        />
        <button type="submit" class="btn btn-primary">Send</button>
      </form>
    `;

    const messagesContainer = threadEl.querySelector(".chat-messages");
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    const composerInput = threadEl.querySelector(".composer-input");
    if (composerInput) {
      composerInput.addEventListener("input", () => {
        composerInput.classList.remove("input-error");
      });
    }
  }

  function renderAll() {
    const hashId = window.location.hash ? window.location.hash.slice(1) : "";
    const data = ensureConversationFromHash(getData(), hashId);
    activeConvId = resolveActiveConvId(data);
    if (activeConvId) {
      markConversationRead(data, activeConvId);
    }
    renderSidebar(data);
    renderThread(data);
  }

  convListEl.addEventListener("click", (e) => {
    const link = e.target.closest(".conversation-item");
    if (!link) return;
    e.preventDefault();
    activeConvId = link.dataset.convId;
    window.history.replaceState(null, "", `#${activeConvId}`);
    renderAll();
  });

  threadEl.addEventListener("submit", (e) => {
    const form = e.target.closest(".chat-composer");
    if (!form) return;
    e.preventDefault();

    const input = form.querySelector(".composer-input");
    const text = input ? input.value.trim() : "";
    if (!activeConvId) return;

    if (!text) {
      if (input) {
        input.classList.add("input-error");
        input.focus();
      }
      showToast("Please write a message before sending.", "error", 2600);
      return;
    }

    if (text.length > 1000) {
      if (input) input.classList.add("input-error");
      showToast(
        "Message is too long (maximum 1000 characters).",
        "error",
        3200,
      );
      return;
    }

    const data = getData();
    const conv = data.conversations.find((c) => c.id === activeConvId);
    if (!conv) return;

    const timeNow = getCurrentTimeHM();
    conv.messages.push({
      sender: "patient",
      text,
      time: timeNow,
    });
    conv.lastTime = timeNow;

    conv.messages[conv.messages.length - 1].id = generateId("msg");
    if (!saveData(data)) {
      showToast("Could not send: browser storage is full.", "error");
      return;
    }
    if (window.TABIBI_SYNC) {
      window.TABIBI_SYNC.onPatientSentMessage(conv);
    }
    renderAll();
    const newInput = threadEl.querySelector(".composer-input");
    if (newInput) newInput.focus();
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => renderSidebar(getData()));
  }

  window.addEventListener("hashchange", renderAll);
  window.addEventListener("storage", (e) => {
    if (e.key === TABIBI_STORAGE_KEY) renderAll();
  });

  renderAll();
});
