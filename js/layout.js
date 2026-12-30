/* The header and footer for every page. This loads before the page draws, so nothing jumps. */
(() => {
    const read = () => { try { return localStorage.getItem("piroma-theme"); } catch { return null; } };
    const wantsDark = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = read() ?? (wantsDark.matches ? "dark" : "light"); };
    apply();
    wantsDark.addEventListener("change", apply);

    const here = location.pathname.split("/").pop() || "index.html";
    const link = ([href, text]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${text}</a>`;
    const icon = (path) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const NAV = [["features.html", "Features"], ["commands.html", "Commands"], ["preview.html", "Try it"], ["setup.html", "Setup"], ["premium.html", "Premium"], ["ai.html", "Piroma AI"], ["status.html", "Status"]];
    const FOOT = {
        Piroma: [["features.html", "Features"], ["commands.html", "Commands"], ["tickets.html", "Tickets"], ["preview.html", "Try it"], ["premium.html", "Premium"], ["dashboard.html", "Dashboard"], ["ai.html", "Piroma AI"]],
        Help: [["setup.html", "Setup builder"], ["faq.html", "Questions"], ["support.html", "Support"], ["status.html", "Status"], ["changelog.html", "Changelog"]],
        About: [["about.html", "About"], ["team.html", "Team"], ["privacy.html", "Privacy"], ["tos.html", "Terms"]]
    };

    customElements.define("site-header", class extends HTMLElement {
        connectedCallback() {
            this.innerHTML = `<a class="skip" href="#main">Skip to content</a>
<div class="container bar">
  <a class="brand" href="index.html"><img src="assets/icon.svg" alt="" width="32" height="32">Piroma</a>
  <nav class="nav" id="site-nav" aria-label="Main">${NAV.map(link).join("")}</nav>
  <div class="tools">
    <button class="icon-btn" type="button" data-palette aria-label="Search the site" title="Search (Ctrl K)">${icon('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>')}</button>
    <button class="icon-btn" type="button" data-theme-toggle aria-label="Switch between light and dark">${icon('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>')}</button>
    <a class="btn small quiet" href="dashboard.html">Dashboard</a>
    <a class="btn small primary" href="support.html" data-invite>Add Piroma</a>
    <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">${icon('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button>
  </div>
</div>`;
            const menu = this.querySelector(".menu-btn");
            const nav = this.querySelector(".nav");
            nav.insertAdjacentHTML("beforeend", '<a class="menu-only" href="dashboard.html" hidden>Dashboard</a>');
            const narrow = matchMedia("(max-width: 560px)");
            const show = () => { nav.querySelector(".menu-only").hidden = !narrow.matches; };
            show();
            narrow.addEventListener("change", show);
            const toggle = (open) => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); };
            menu.addEventListener("click", () => toggle(!nav.classList.contains("open")));
            this.addEventListener("keydown", (event) => { if (event.key === "Escape") toggle(false); });
            this.querySelector("[data-theme-toggle]").addEventListener("click", () => {
                const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
                try { localStorage.setItem("piroma-theme", next); } catch { /* Private browsing: it lasts for this page. */ }
                document.documentElement.dataset.theme = next;
            });
        }
    });
    customElements.define("site-footer", class extends HTMLElement {
        connectedCallback() {
            this.innerHTML = `<div class="container"><div class="foot">
  <div class="stack"><a class="brand" href="index.html"><img src="assets/icon.svg" alt="" width="32" height="32">Piroma</a><p class="muted">Moderation, tickets, Roblox roles and staff records for Discord servers.</p></div>
  ${Object.entries(FOOT).map(([title, links]) => `<nav aria-label="${title}"><h2>${title}</h2><ul>${links.map((l) => `<li>${link(l)}</li>`).join("")}</ul></nav>`).join("")}
</div><p class="foot-end">© 2026 Piroma. Not affiliated with Discord or Roblox.</p></div>`;
        }
    });
})();
