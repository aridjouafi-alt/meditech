/* =========================================================================
 * ui.js — small shared UI pieces used on every page:
 *   - password visibility toggle (eye icon) on every password field
 *   - language switcher (English / العربية)
 *   - month calendar renderer (doctor dashboard + patient appointments)
 * Loads after i18n.js.
 * ========================================================================= */
(() => {
  "use strict";

  const t = (text) => (window.TABIBI_I18N ? window.TABIBI_I18N.t(text) : text);

  /* ----------------------------- eye toggle ----------------------------- */
  const EYE =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const EYE_OFF =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22"/></svg>';

  function setToggleState(btn, input, visible) {
    input.type = visible ? "text" : "password";
    btn.innerHTML = visible ? EYE_OFF : EYE;
    btn.setAttribute("aria-pressed", String(visible));
    btn.setAttribute("aria-label", t(visible ? "Hide password" : "Show password"));
    btn.title = t(visible ? "Hide password" : "Show password");
  }

  function addPasswordToggles(root = document) {
    root.querySelectorAll('input[type="password"]').forEach((input) => {
      if (input.dataset.eyeToggle) return;
      // Pages that already have their own Show/Hide button keep it.
      if (
        (input.id && document.querySelector(`.password-toggle[data-target="${input.id}"]`)) ||
        (input.parentElement && input.parentElement.querySelector(".toggle-password, .password-toggle"))
      ) {
        input.dataset.eyeToggle = "existing";
        return;
      }
      input.dataset.eyeToggle = "1";

      const wrap = document.createElement("span");
      wrap.className = "password-field";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "password-eye";
      if (input.id) btn.setAttribute("aria-controls", input.id);
      setToggleState(btn, input, false);
      btn.addEventListener("click", () => {
        setToggleState(btn, input, input.type === "password");
        input.focus();
      });
      wrap.appendChild(btn);

      // Form resets put the field back to hidden.
      if (input.form) {
        input.form.addEventListener("reset", () => setToggleState(btn, input, false));
      }
    });
  }

  /* -------------------------- language switcher ------------------------- */
  function buildSwitcher() {
    const box = document.createElement("div");
    box.className = "lang-switch";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Language");
    box.setAttribute("data-i18n-skip", "");
    [
      { code: "en", label: "EN", name: "English" },
      { code: "ar", label: "ع", name: "العربية" },
    ].forEach(({ code, label, name }) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lang-switch-btn";
      b.dataset.lang = code;
      b.lang = code;
      b.textContent = label;
      b.title = name;
      b.setAttribute("aria-label", name);
      b.addEventListener("click", () => {
        if (window.TABIBI_I18N) window.TABIBI_I18N.setLanguage(code);
        refreshSwitchers();
      });
      box.appendChild(b);
    });
    return box;
  }

  function refreshSwitchers() {
    const lang = window.TABIBI_I18N ? window.TABIBI_I18N.getLanguage() : "en";
    document.querySelectorAll(".lang-switch-btn").forEach((b) => {
      const active = b.dataset.lang === lang;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

  /* Places the switcher in the page's existing header area. */
  function mountSwitcher() {
    if (document.querySelector(".lang-switch")) return;
    const spots = [
      [".header-user-section", "prepend"], // patient portal header
      [".site-header .header-home", "before"], // doctor portal header
      [".blocks .header-right", "prepend"], // admin header
      ["header nav", "append"], // public pages + home page
      ["header", "append"],
    ];
    const sw = buildSwitcher();
    for (const [sel, how] of spots) {
      const el = document.querySelector(sel);
      if (!el) continue;
      if (how === "append" && el.tagName === "UL") {
        const li = document.createElement("li");
        li.className = "lang-switch-item";
        li.appendChild(sw);
        el.appendChild(li);
      } else if (how === "append") el.appendChild(sw);
      else if (how === "prepend") el.prepend(sw);
      else if (how === "before") el.parentNode.insertBefore(sw, el);
      refreshSwitchers();
      return;
    }
    sw.classList.add("lang-switch-floating");
    document.body.appendChild(sw);
    refreshSwitchers();
  }

  /* --------------------------- month calendar --------------------------- */
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  /* Renders a month grid (Monday first) into a <table class="mini-calendar">.
   * opts: year, month (0-11), marks: { "YYYY-MM-DD": "tooltip" },
   *       selected: iso, onNavigate(delta), onSelect(iso) */
  function renderMonthCalendar(table, opts) {
    if (!table) return;
    const { year, month, marks = {}, selected = "", onNavigate, onSelect } = opts;
    const locale = window.TABIBI_I18N ? window.TABIBI_I18N.locale() : "en-GB";
    const monthName = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
      new Date(year, month, 1),
    );
    const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: "short" });
    // 2024-01-01 is a Monday
    const dayHeads = Array.from({ length: 7 }, (_, i) =>
      weekdayFmt.format(new Date(2024, 0, 1 + i)),
    );

    const firstDayJs = new Date(year, month, 1).getDay();
    const startOffset = (firstDayJs + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

    let rows = "";
    let day = 1;
    for (let r = 0; r < 6 && day <= daysInMonth; r++) {
      let cells = "";
      for (let c = 0; c < 7; c++) {
        if ((r === 0 && c < startOffset) || day > daysInMonth) {
          cells += "<td></td>";
        } else {
          const iso = `${year}-${pad2(month + 1)}-${pad2(day)}`;
          const cls = [];
          if (iso === todayIso) cls.push("today");
          if (marks[iso]) cls.push("has-appointment");
          if (iso === selected) cls.push("is-selected");
          const attrs = marks[iso]
            ? ` data-date="${iso}" tabindex="0" role="button" title="${String(marks[iso]).replace(/"/g, "&quot;")}" aria-label="${iso}: ${String(marks[iso]).replace(/"/g, "&quot;")}"`
            : "";
          cells += `<td${cls.length ? ` class="${cls.join(" ")}"` : ""}${attrs}>${day}</td>`;
          day++;
        }
      }
      rows += `<tr>${cells}</tr>`;
    }

    table.innerHTML = `
      <caption>
        <span class="mini-cal-head">
          <button type="button" class="mini-cal-nav" data-dir="-1" aria-label="${t("Previous month")}">&#8249;</button>
          <span class="mini-cal-title" aria-live="polite" data-i18n-skip>${monthName}</span>
          <button type="button" class="mini-cal-nav" data-dir="1" aria-label="${t("Next month")}">&#8250;</button>
        </span>
      </caption>
      <thead data-i18n-skip><tr>${dayHeads.map((d) => `<th scope="col">${d}</th>`).join("")}</tr></thead>
      <tbody>${rows}</tbody>
    `;

    table.querySelectorAll(".mini-cal-nav").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof onNavigate === "function") onNavigate(Number(btn.dataset.dir));
      });
    });
    if (typeof onSelect === "function") {
      table.querySelectorAll("td[data-date]").forEach((td) => {
        const pick = () => onSelect(td.dataset.date);
        td.addEventListener("click", pick);
        td.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick();
          }
        });
      });
    }
  }


  /* --------------------------- injected styles -------------------------- */
  function injectStyles() {
    if (document.getElementById("tabibi-ui-styles")) return;
    const style = document.createElement("style");
    style.id = "tabibi-ui-styles";
    style.textContent = `
      .password-field { position: relative; display: block; width: 100%; }
      .password-field > input { width: 100%; padding-inline-end: 44px !important; box-sizing: border-box; }
      .password-eye {
        position: absolute; inset-inline-end: 6px; top: 50%; transform: translateY(-50%);
        display: inline-flex; align-items: center; justify-content: center;
        width: 34px; height: 34px; padding: 0; border: none; border-radius: 8px;
        background: transparent; color: #5b717a; cursor: pointer;
      }
      .password-eye:hover { color: #147d80; background: rgba(20, 125, 128, 0.08); }
      .password-eye:focus-visible { outline: 2px solid #147d80; outline-offset: 1px; }
      .lang-switch {
        display: inline-flex; align-items: center; gap: 2px; padding: 2px;
        border: 1px solid rgba(20, 125, 128, 0.35); border-radius: 999px;
        background: rgba(255, 255, 255, 0.9); vertical-align: middle; flex-shrink: 0;
      }
      .lang-switch-btn {
        min-width: 34px; height: 28px; padding: 0 8px; border: none; border-radius: 999px;
        background: transparent; color: #147d80; font: 600 13px/1 "Inter", "Segoe UI", Tahoma, sans-serif;
        cursor: pointer;
      }
      .lang-switch-btn.is-active { background: #147d80; color: #ffffff; }
      .lang-switch-btn:focus-visible { outline: 2px solid #f0b04a; outline-offset: 1px; }
      header nav .lang-switch { margin-inline-start: 12px; }
      .lang-switch-floating { position: fixed; bottom: 16px; inset-inline-end: 16px; z-index: 9000; }
    `;
    document.head.appendChild(style);
  }

  window.TABIBI_UI = { addPasswordToggles, renderMonthCalendar, refreshSwitchers };

  function init() {
    injectStyles();
    addPasswordToggles();
    mountSwitcher();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("tabibi:language-changed", refreshSwitchers);
})();
