import { copy, h } from "./site.js";

const form = document.querySelector("#setup-form");
const out = document.querySelector("#setup-commands");
const count = document.querySelector("#setup-count");
const KEY = "piroma-setup";

function lines() {
    const data = new FormData(form);
    const get = (name) => String(data.get(name) ?? "").trim();
    const prefix = get("prefix") || "!";
    const role = (key, name) => get(name) && `${prefix}config ${key} @${get(name).replace(/^@/, "")}`;
    const channel = (key, name) => get(name) && `${prefix}config ${key} #${get(name).replace(/^#/, "")}`;
    return [
        prefix !== "!" && `!config prefix ${prefix}`,
        role("adminrole", "adminrole"), role("modrole", "modrole"), role("staffrole", "staffrole"),
        channel("modlog", "modlog"), channel("serverlog", "serverlog"),
        ...(data.has("tickets") ? [channel("ticketlog", "ticketlog"), get("ticketlimit") !== "1" && `${prefix}config ticketlimit ${get("ticketlimit")}`, get("autoclose") && `${prefix}config ticketautoclose ${get("autoclose")}`] : []),
        ...(data.has("roblox") ? [role("verifiedrole", "verifiedrole"), /^\d+$/.test(get("group")) && `${prefix}setgroup ${get("group")}`, `${prefix}keys`, `${prefix}bindall`] : []),
        ...(data.has("staff") ? [channel("stafflog", "stafflog"), channel("promotions", "promotions"), channel("infractions", "infractions"), channel("loachannel", "loachannel")] : []),
        data.has("invites") && `${prefix}automod invites on`, data.has("spam") && `${prefix}automod spam on`, get("mentions") && `${prefix}automod mentions ${get("mentions")}`,
        data.has("roblox") && `${prefix}verifypanel`, data.has("tickets") && `${prefix}ticketpanel`
    ].filter(Boolean);
}
function draw() {
    for (const box of form.querySelectorAll("[data-needs]")) box.hidden = !form.elements[box.dataset.needs].checked;
    const list = lines();
    out.replaceChildren(...list.map((line) => h("li", { class: "row spread", style: "flex-wrap:nowrap;padding:7px 0;border-top:1px solid var(--line)" }, h("code", { style: "overflow-wrap:anywhere" }, line), h("button", { class: "btn small quiet", type: "button", "aria-label": `Copy ${line}`, onclick: () => copy(line) }, "Copy"))));
    count.textContent = `${list.length} ${list.length === 1 ? "command" : "commands"}`;
    try { localStorage.setItem(KEY, JSON.stringify([...form.elements].filter((e) => e.name).map((e) => [e.name, e.type === "checkbox" ? e.checked : e.value]))); } catch { /* Not saved in private browsing. */ }
}
try {
    for (const [name, value] of JSON.parse(localStorage.getItem(KEY)) ?? []) {
        const field = form.elements[name];
        if (field) field[field.type === "checkbox" ? "checked" : "value"] = value;
    }
} catch { /* Start fresh. */ }
form.addEventListener("input", draw);
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#setup-copy").addEventListener("click", () => copy(lines().join("\n")));
document.querySelector("#setup-reset").addEventListener("click", () => { form.reset(); draw(); });
draw();
