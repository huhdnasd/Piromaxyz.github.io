import { COMMANDS } from "./commands-data.js";
import { copy, h } from "./site.js";

const list = document.querySelector("#command-list");
const search = document.querySelector("#command-search");
const level = document.querySelector("#command-level");
const chips = document.querySelector("#command-categories");
const total = document.querySelector("#command-count");
const LEVELS = ["Everyone", "Staff", "Moderator", "Admin", "Owner"];
const TONE = { Everyone: "ok", Staff: "", Moderator: "warn", Admin: "hot", Owner: "bad", "Bot host": "bad" };
const categories = ["All", ...new Set(COMMANDS.map((c) => c.category))];
let category = "All";

const rows = COMMANDS.map((c) => {
    const start = c.slash ? "/" : "!";
    const example = `${start}${c.name}${c.usage ? ` ${c.usage}` : ""}`;
    return { c, text: `${c.name} ${c.aliases.join(" ")} ${c.desc} ${c.category}`.toLowerCase(), node: h("details", { class: "command", id: c.name },
        h("summary", {}, h("b", {}, `${start}${c.name}`), h("span", {}, c.desc), h("span", { class: `tag ${TONE[c.level]}` }, c.level)),
        h("div", { class: "more" }, h("code", { class: "code" }, example),
            c.options.length > 0 && h("dl", {}, c.options.map((o) => [h("dt", {}, o.name), h("dd", {}, o.required ? "" : "Optional. ", o.choices ? `One of: ${o.choices.join(", ")}` : o.desc)])),
            h("p", { class: "muted" }, c.slash ? `Also works as !${c.name}` : "Only works with !, not /", c.aliases.length ? `${c.slash ? ", " : ". Also works as "}${c.aliases.map((a) => `!${a}`).join(" or ")}` : "", "."),
            h("div", { class: "row" }, h("button", { class: "btn small", type: "button", onclick: () => copy(example) }, "Copy command"), h("button", { class: "btn small quiet", type: "button", onclick: () => copy(`${location.origin}${location.pathname}#${c.name}`) }, "Copy link")))) };
});
const groups = categories.slice(1).map((name) => ({ name, node: h("section", { style: "padding:0", "aria-label": name }, h("h2", { class: "group-title" }, name), rows.filter((r) => r.c.category === name).map((r) => r.node)) }));
list.replaceChildren(...groups.map((g) => g.node));
level.append(...LEVELS.map((name, i) => h("option", { value: i }, i ? `${name} and below` : name)));

function draw() {
    const words = search.value.toLowerCase().replace(/[/!]/g, " ").split(/\s+/).filter(Boolean);
    const limit = level.value === "" ? 99 : Number(level.value);
    let shown = 0;
    for (const { c, text, node } of rows) {
        const rank = LEVELS.indexOf(c.level);
        const match = (category === "All" || c.category === category) && (limit === 99 || (rank >= 0 && rank <= limit)) && words.every((w) => text.includes(w));
        node.hidden = !match;
        shown += match;
    }
    groups.forEach((g) => { g.node.hidden = !g.node.querySelector(".command:not([hidden])"); });
    total.textContent = shown ? `${shown} ${shown === 1 ? "command" : "commands"}` : "Nothing matches. Try fewer words or another category.";
}
chips.append(...categories.map((name) => h("button", { class: "chip", type: "button", "aria-pressed": String(name === "All"), onclick: ({ currentTarget }) => {
    category = name;
    chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === currentTarget)));
    draw();
} }, name)));
search.addEventListener("input", draw);
level.addEventListener("change", draw);
draw();

function openFromLink() {
    const row = rows.find((r) => r.c.name === location.hash.slice(1));
    if (!row) return;
    if (row.node.hidden) { search.value = ""; level.value = ""; chips.firstChild.click(); }
    row.node.open = true;
    row.node.scrollIntoView();
}
window.addEventListener("hashchange", openFromLink);
openFromLink();
