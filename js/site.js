import { DISCORD_APP_ID, SUPPORT_URL, inviteUrl } from "./bot-dashboard-config.js";

/** Builds an element. Text is always added as text, never as HTML. */
export function h(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props ?? {})) {
        if (value === undefined || value === null || value === false) continue;
        if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
        else if (key === "class") element.className = value;
        else if (["value", "checked", "disabled", "selected", "hidden", "open"].includes(key)) element[key] = value;
        else element.setAttribute(key, value === true ? "" : value);
    }
    element.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
    return element;
}

export function toast(text, bad = false) {
    let list = document.querySelector(".toasts");
    if (!list) {
        list = h("div", { class: "toasts", role: "status", "aria-live": "polite" });
        document.body.append(list);
    }
    const item = h("div", { class: `toast${bad ? " bad" : ""}` }, text);
    list.append(item);
    setTimeout(() => item.remove(), bad ? 9000 : 4500);
}

export async function copy(text) {
    try {
        await navigator.clipboard.writeText(text);
        toast("Copied.");
    } catch {
        toast("Your browser blocked copying. Select the text and copy it yourself.", true);
    }
}

export function setInvite(appId) {
    const url = inviteUrl(appId);
    document.querySelectorAll("[data-invite]").forEach((link) => {
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        if (url === SUPPORT_URL) link.title = "Opens the support server, where you can get the invite";
        else link.removeAttribute("title");
    });
}
setInvite(DISCORD_APP_ID);

const PAGES = [
    ["index.html", "Home", "What Piroma does"], ["features.html", "Features", "Everything the bot can do"], ["commands.html", "Commands", "Search every command"],
    ["preview.html", "Try it", "Use the commands in a pretend server"], ["setup.html", "Setup builder", "Make your setup commands"], ["dashboard.html", "Dashboard", "Manage your server"],
    ["tickets.html", "Tickets", "How support tickets work"], ["premium.html", "Premium", "Plans and prices"], ["ai.html", "Piroma AI", "3D models and chat building for Roblox Studio"], ["status.html", "Status", "Is the bot online?"], ["faq.html", "Questions", "Common answers"],
    ["support.html", "Support", "Get help"], ["changelog.html", "Changelog", "What changed"], ["team.html", "Team", "Who makes Piroma"], ["about.html", "About", "Why it exists"], ["privacy.html", "Privacy", "What is stored"], ["tos.html", "Terms", "Rules for using it"]
];

let palette;
async function openPalette() {
    if (!palette) {
        const { COMMANDS } = await import("./commands-data.js");
        const items = [...PAGES.map(([href, name, about]) => ({ href, name, about })), ...COMMANDS.map((c) => ({ href: `commands.html#${c.name}`, name: `${c.slash ? "/" : "!"}${c.name}`, about: c.desc, extra: c.aliases.join(" ") }))];
        const list = h("ul", { role: "listbox", id: "palette-list", "aria-label": "Results" });
        const input = h("input", { type: "search", placeholder: "Search pages and commands", "aria-label": "Search pages and commands", autocomplete: "off", role: "combobox", "aria-expanded": "true", "aria-controls": "palette-list" });
        let at = 0;
        const mark = () => list.querySelectorAll("a").forEach((a, i) => {
            a.setAttribute("aria-selected", String(i === at));
            if (i === at) { a.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", a.id); }
        });
        const draw = () => {
            const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
            const score = (item) => (item.name.toLowerCase().replace("/", "").startsWith(words[0]?.replace("/", "") ?? "") ? 0 : 1);
            const found = items.filter((item) => words.every((w) => `${item.name} ${item.about} ${item.extra ?? ""}`.toLowerCase().includes(w))).sort((a, b) => score(a) - score(b)).slice(0, 40);
            at = 0;
            list.replaceChildren(...(found.length ? found.map((item, i) => h("li", { role: "presentation" }, h("a", { href: item.href, id: `palette-${i}`, role: "option", tabindex: "-1", onclick: () => palette.close() }, h("b", {}, item.name), h("span", {}, item.about))))
                : [h("li", { class: "muted", style: "padding:14px" }, "Nothing matches. Try a shorter word.")]));
            mark();
        };
        input.addEventListener("input", draw);
        input.addEventListener("keydown", (event) => {
            const links = list.querySelectorAll("a");
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                at = (at + (event.key === "ArrowDown" ? 1 : -1) + links.length) % (links.length || 1);
                mark();
            } else if (event.key === "Enter") links[at]?.click();
        });
        palette = h("dialog", { class: "palette", "aria-label": "Search" }, input, list);
        palette.addEventListener("click", (event) => { if (event.target === palette) palette.close(); });
        document.body.append(palette);
        palette.reset = () => { input.value = ""; draw(); };
    }
    palette.reset();
    if (!palette.open) palette.showModal();
}
document.addEventListener("click", (event) => { if (event.target.closest("[data-palette]")) openPalette(); });
document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openPalette(); }
});
