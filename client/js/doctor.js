document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  if (!menuToggle || !sidebar || !overlay) return;

  function setSidebar(open) {
    sidebar.classList.toggle("open", open);
    overlay.classList.toggle("active", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("no-scroll", open);
  }

  menuToggle.addEventListener("click", () => {
    setSidebar(!sidebar.classList.contains("open"));
  });

  overlay.addEventListener("click", () => setSidebar(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setSidebar(false);
  });
  sidebar.querySelectorAll("nav a").forEach((link) => {
    link.addEventListener("click", () => setSidebar(false));
  });
});