import { BOT_API_BASE_URL } from "./bot-dashboard-config.js";
import { ago, cardText, embedView } from "./discord-view.js";
import { h, setInvite, toast } from "./site.js";

const main = document.querySelector("#main");
const LEVELS = ["Everyone", "Staff", "Moderator", "Admin", "Owner"];
const DANGER = new Set(["ban", "tempban", "softban", "kick", "purge", "clearwarns", "delete", "bindall", "unbind", "uninfract", "ticketblock"]);
const PRIORITY = { urgent: "bad", high: "warn", normal: "", low: "ok" };
const TYPE = { USER: 6, CHANNEL: 7, ROLE: 8, INTEGER: 4, BOOLEAN: 5 };
let session;
let servers = [];
let guildId = "";
let kit; // Commands, channels and roles for the open server.
let drawing = 0;
const SETTING_NAMES = { adminrole: "Admin role", modrole: "Moderator role", staffrole: "Staff role", modlog: "Moderation log", serverlog: "Server log", stafflog: "Staff log", ticketlog: "Ticket transcripts", promotions: "Promotion posts", infractions: "Infraction posts", loachannel: "Leave requests", ticketcategory: "Ticket category", ticketlimit: "Tickets per person", ticketping: "Ping support roles", ticketautoclose: "Close quiet tickets", ticketdelete: "Delete closed tickets", welcomechannel: "Welcome channel", goodbyechannel: "Goodbye channel", verifiedrole: "Verified role", unverifiedrole: "Unverified role", loarole: "On leave role", nickname: "Nickname format", prefix: "Command prefix" };

/* ---- Talking to the API ---- */
/** Codes for answers that arrive without one, such as from the rate limiter. The bot's ERRORS.md explains them all. */
const CODES = { 400: 706, 401: 805, 403: 806, 404: 706, 429: 804, 502: 801, 503: 802, 504: 803 };
async function http(path, body) {
    let response;
    try {
        response = await fetch(BOT_API_BASE_URL + path, {
            method: body ? "POST" : "GET", credentials: "include", cache: "no-store",
            headers: body ? { "Content-Type": "application/json", "X-CSRF-Token": session?.csrfToken ?? "" } : {},
            body: body && JSON.stringify(body)
        });
    } catch {
        throw new Error("Couldn't reach the dashboard service. It may be offline. (PIR-801)");
    }
    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { session = null; signIn("You've been signed out. Sign in again to carry on."); }
    if (!response.ok) {
        const text = data.error ?? (response.status === 429 ? "Too many requests. Wait a minute and try again." : "Something went wrong. Try again.");
        const code = CODES[response.status] ?? (response.status >= 500 && 812);
        throw new Error(/\(PIR-\d+\)/.test(text) || !code ? text : `${text} (PIR-${code})`);
    }
    return data;
}
const bot = (method, params = {}) => http("/api/bot", { method, params: { guildId, ...params } });

/** Runs a bot command. Throws with the bot's own explanation when it refuses. */
async function run(command, options = {}, channelId, ping) {
    const clean = Object.fromEntries(Object.entries(options).filter(([, v]) => v !== "" && v !== undefined && v !== null));
    const result = await bot("run", { command, options: clean, ...(channelId && { channelId }), ...(ping && { ping }) });
    const text = result.replies.map((r) => r.embeds.map((e) => e.description ?? e.title).join(" ") || r.content).join(" ").replace(/\*\*|`/g, "")
        .replace(/<(@&|@|#)(\d+)>/g, (_, kind, id) => ({ "@": id === session.user.id ? session.user.username : "that member", "@&": names().roles[id] ?? "that role", "#": `#${names().channels[id] ?? "that channel"}` })[kind]);
    if (!result.ok) throw new Error(text || "The bot couldn't do that.");
    return { ...result, text: text || (result.running ? "Still working on it. Check Discord for the result." : "Done.") };
}

/* ---- Small pieces ---- */
const can = (name) => kit.commands.some((c) => c.name === name);
const nameOf = (people, id) => people?.[id]?.name ?? id ?? "Nobody";
const person = (people, id) => (id ? h("span", { class: "user", title: id }, people?.[id]?.avatar && h("img", { class: "face", src: people[id].avatar, alt: "", loading: "lazy" }), h("span", {}, nameOf(people, id))) : h("span", { class: "muted" }, "Nobody"));
const when = (ms) => h("time", { datetime: new Date(ms).toISOString(), title: new Date(ms).toLocaleString() }, ago(ms));
const names = (people = {}) => ({
    users: Object.fromEntries(Object.entries(people).map(([id, p]) => [id, p.name])),
    roles: Object.fromEntries(kit.roles.map((r) => [r.id, r.name])), channels: Object.fromEntries([...kit.channels, ...kit.categories].map((c) => [c.id, c.name]))
});
const btn = (text, onclick, kind = "quiet") => h("button", { class: `btn small ${kind}`, type: "button", onclick }, text);
const table = (heads, rows, empty) => (rows.length ? h("div", { class: "table-wrap", tabindex: "0" }, h("table", {}, h("thead", {}, h("tr", {}, heads.map((t) => h("th", { scope: "col" }, t || h("span", { class: "sr-only" }, "Actions"))))), h("tbody", {}, rows))) : h("p", { class: "empty" }, empty));
const row = (...cells) => h("tr", {}, cells.map((c) => (c instanceof HTMLTableCellElement ? c : h("td", {}, c))));
/** Says which plan a page needs, or nothing when this server has it. */
const planNote = (feature, text) => kit.locked?.[feature] && h("div", { class: "box plan-note" }, h("p", {}, h("b", {}, `${kit.locked[feature]} feature. `), text), h("a", { class: "btn small primary", href: "premium.html" }, "See plans"));
const title = (text, ...extra) => h("div", { class: "row spread" }, h("h1", {}, text), h("div", { class: "row" }, extra));

function duration(ms) {
    const out = [];
    let left = Number(ms);
    for (const [unit, size] of [["d", 864e5], ["h", 36e5], ["m", 6e4], ["s", 1e3]]) {
        const n = Math.floor(left / size);
        if (n) out.push(`${n}${unit}`);
        left -= n * size;
    }
    return out.join("");
}

/** A box that finds members by name as you type. Its value is the chosen ID. */
function memberPicker(id, required, preset, strict = true) {
    const input = h("input", { id, type: "text", placeholder: "Type a username or paste an ID", autocomplete: "off", required, value: preset?.name ?? "" });
    const list = h("ul", { hidden: true });
    let value = preset?.id ?? "";
    let timer;
    let turn = 0;
    const choose = (m) => { value = m.id; input.value = m.name; list.hidden = true; input.focus(); };
    input.addEventListener("input", () => {
        value = /^\d{17,20}$/.test(input.value.trim()) ? input.value.trim() : "";
        clearTimeout(timer);
        const mine = ++turn;
        timer = setTimeout(async () => {
            if (input.value.trim().length < 2) { list.hidden = true; return; }
            try {
                const { members } = await bot("members", { query: input.value });
                if (mine !== turn) return;
                list.hidden = false;
                list.replaceChildren(...(members.length ? members.map((m) => h("li", {}, h("button", { type: "button", onclick: () => choose(m) }, m.avatar && h("img", { class: "face", src: m.avatar, alt: "" }), h("b", {}, m.name), m.display !== m.name && h("span", { class: "muted" }, m.display))))
                    : [h("li", { class: "muted", style: "padding:8px 10px" }, "Nobody by that name here.")]));
            } catch (error) { toast(error.message, true); }
        }, 300);
    });
    const node = h("div", { class: "picker" }, input, list);
    node.addEventListener("focusout", (event) => { if (!node.contains(event.relatedTarget)) list.hidden = true; });
    node.addEventListener("keydown", (event) => { if (event.key === "Escape" && !list.hidden) { event.preventDefault(); list.hidden = true; } });
    return { node, get value() { return value || input.value.trim(); }, get missing() { return strict && !value && input.value.trim() ? "Pick someone from the list. (PIR-202)" : ""; } };
}

const channelSelect = (id, required, preset = "", list = kit.channels, none = "Choose a channel") => h("select", { id, required }, h("option", { value: "" }, none), list.map((c) => h("option", { value: c.id, selected: c.id === preset }, `${list === kit.channels ? "#" : ""}${c.name}`)));
const roleSelect = (id, required, preset = "", none = "Choose a role") => h("select", { id, required }, h("option", { value: "" }, none), kit.roles.map((r) => h("option", { value: r.id, selected: r.id === preset }, r.name)));

function inputFor(option, id, preset) {
    const { type, required } = option;
    if (type === TYPE.USER) return memberPicker(id, required, preset);
    // These also take a Roblox name, so what was typed is fine as it is.
    if (option.name === "user") return memberPicker(id, required, preset, false);
    let node;
    if (option.choices) node = h("select", { id, required }, !required && h("option", { value: "" }, "None"), option.choices.map((c) => h("option", { value: c.value, selected: c.value === preset }, c.name)));
    else if (type === TYPE.CHANNEL) node = channelSelect(id, required, preset);
    else if (type === TYPE.ROLE) node = roleSelect(id, required, preset);
    else if (type === TYPE.BOOLEAN) { node = h("input", { id, type: "checkbox" }); return { node, get value() { return node.checked || ""; } }; }
    else if (type === TYPE.INTEGER) { node = h("input", { id, type: "number", required, min: option.min, max: option.max, value: preset ?? "" }); return { node, get value() { return node.value === "" ? "" : Number(node.value); } }; }
    else if (["reason", "text"].includes(option.name)) node = h("textarea", { id, required, rows: 3, maxlength: 1900, value: preset ?? "" });
    else node = h("input", { id, type: "text", required, value: preset ?? "", maxlength: 1000 });
    return { node, get value() { return node.value.trim(); } };
}

/** Opens a form for any bot command, built from what that command accepts. */
function openCommand(name, { preset = {}, channelId = "", heading, after = render } = {}) {
    const command = kit.commands.find((c) => c.name === name);
    if (!command) { toast("You don't have access to that command here. (PIR-101)", true); return; }
    const fields = command.options.map((o) => ({ o, input: inputFor(o, `f-${o.name}`, preset[o.name]) }));
    const where = command.needsChannel && !channelId ? h("div", { class: "field" }, h("label", { for: "f-where" }, "Where"), channelSelect("f-where", true)) : null;
    const problem = h("p", { class: "error-message", role: "alert" });
    const replies = h("div", { class: "replies", "aria-live": "polite" });
    const go = h("button", { class: `btn ${DANGER.has(name) ? "danger" : "primary"}`, type: "submit" }, heading ?? `Run /${name}`);
    const cancel = h("button", { class: "btn quiet", type: "button", onclick: () => dialog.close() }, "Cancel");
    const shown = where ? fields.filter((f) => f.o.name !== "channel") : fields;
    const form = h("form", { novalidate: false }, h("div", { class: "stack", style: "gap:6px" }, h("h2", {}, heading ?? `/${name}`), h("p", { class: "muted" }, `${command.desc}.`)), where,
        shown.map(({ o, input }) => h("div", { class: "field" }, h("label", { for: `f-${o.name}` }, o.name.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), !o.required && h("small", {}, " (optional)")), input.node, o.description && !["Who?", "Why?"].includes(o.description) && h("small", {}, o.description))),
        problem, replies, h("div", { class: "foot-row" }, cancel, go));
    const dialog = h("dialog", { class: "form-dialog", "aria-label": heading ?? name }, form);
    let changed = false;
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const missing = fields.map((f) => f.input.missing).find(Boolean);
        if (missing) { problem.textContent = missing; return; }
        problem.textContent = "";
        replies.replaceChildren();
        go.disabled = true;
        const label = go.textContent;
        go.textContent = "Working…";
        try {
            const options = Object.fromEntries(fields.map(({ o, input }) => [o.name, input.value]));
            const picked = where?.querySelector("select").value;
            if (picked && command.options.some((o) => o.name === "channel")) options.channel = picked;
            const result = await run(name, options, channelId || picked);
            changed = true;
            const known = Object.fromEntries(fields.filter((f) => f.input.node.matches?.(".picker") && /^\d+$/.test(f.input.value)).map((f) => [f.input.value, { name: f.input.node.querySelector("input").value }]));
            replies.replaceChildren(...result.replies.flatMap((r) => [r.content && h("p", {}, r.content), ...r.embeds.map((e) => embedView(e, names(known))), ...r.files.map(download)]).filter(Boolean));
            if (!replies.children.length) replies.append(h("p", { class: "done" }, result.text));
            cancel.textContent = "Done";
            go.textContent = "Run again";
        } catch (error) {
            problem.textContent = error.message;
            go.textContent = label;
        }
        go.disabled = false;
    });
    dialog.addEventListener("close", () => { dialog.remove(); if (changed) after(); });
    document.body.append(dialog);
    dialog.showModal();
}
function download(file) {
    const url = URL.createObjectURL(new Blob([file.text], { type: "application/octet-stream" }));
    return h("a", { class: "btn small", href: url, download: file.name }, `Download ${file.name}`);
}
async function quick(button, name, options, channelId) {
    button.disabled = true;
    try { toast((await run(name, options, channelId)).text); render(); } catch (error) { toast(error.message, true); button.disabled = false; }
}

/* ---- Pages ---- */
function activityChart(days) {
    if (!days.some(Boolean)) return h("p", { class: "muted" }, "No cases in the last 30 days.");
    const top = Math.max(...days, 1);
    const day = (i) => new Date(Date.now() - (days.length - 1 - i) * 864e5).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    const tip = h("div", { class: "tip", hidden: true });
    const label = (n, i) => `${day(i)}: ${n} ${n === 1 ? "case" : "cases"}`;
    const bars = h("div", { class: "bars" }, days.map((n, i) => {
        const show = () => { tip.textContent = label(n, i); tip.style.left = `${Math.min(88, Math.max(12, ((i + 0.5) / days.length) * 100))}%`; tip.hidden = false; };
        const hide = () => { tip.hidden = true; };
        return h("button", { type: "button", tabindex: n ? "0" : "-1", "aria-label": label(n, i), onmouseenter: show, onfocus: show, onmouseleave: hide, onblur: hide }, n > 0 && h("i", { style: `height:${Math.max(3, (n / top) * 100)}%` }));
    }));
    return h("div", { class: "chart" }, tip, bars, h("div", { class: "axis" }, h("span", {}, day(0)), h("span", {}, `Busiest day: ${Math.max(...days)}`), h("span", {}, "Today")),
        h("details", { style: "margin-top:12px" }, h("summary", { class: "muted" }, "Show as a table"), table(["Day", "Cases"], days.map((n, i) => row(day(i), n)).reverse().filter((_, i) => days[days.length - 1 - i]), "No cases in the last 30 days.")));
}
const caseTone = (type) => (/^(Un|Removed)/.test(type) ? "ok" : /ban|Kick/i.test(type) ? "bad" : /Warn|Mute|Automod/i.test(type) ? "warn" : "");

const PAGES = {
    overview: { label: "Overview", show: () => true, async draw() {
        const data = await bot("overview");
        const numbers = [["Members", data.memberCount.toLocaleString()],
            ...(data.tickets ? [["Open tickets", data.tickets.open], ["Unclaimed tickets", data.tickets.unclaimed]] : []),
            ...(data.cases ? [["Cases in 30 days", data.cases.days.reduce((a, b) => a + b, 0)], ["Active warnings", data.cases.warnings]] : []),
            ...(data.ratings?.rated ? [["Ticket rating", `${data.ratings.average.toFixed(1)} / 5`]] : [])];
        const left = data.setup?.filter((s) => !s.done) ?? [];
        return [title(data.name, can("warn") && btn("Warn", () => openCommand("warn", { heading: "Warn someone" })), can("mute") && btn("Mute", () => openCommand("mute", { heading: "Mute someone" })), can("ban") && btn("Ban", () => openCommand("ban", { heading: "Ban someone" }))),
            h("div", { class: "numbers" }, numbers.map(([label, n]) => h("div", {}, h("strong", {}, n), h("span", {}, label)))),
            data.plan && h("section", { class: "box" }, h("div", { class: "row spread" }, h("h2", {}, `Plan: ${data.plan.name}`), data.plan.features.some((f) => !f.on) && h("a", { class: "btn small quiet", href: "premium.html" }, "See plans")),
                h("ul", { class: "plan-list" }, data.plan.features.map((f) => h("li", { class: f.on ? "on" : "" }, f.name, !f.on && h("span", { class: "tag" }, f.plan)))), h("p", { class: "muted" }, "Server ID: ", h("code", {}, guildId), ". Include it when you buy a plan.")),
            left.length > 0 && h("section", { class: "box" }, h("div", { class: "row spread" }, h("h2", {}, "Finish setting up"), h("a", { class: "btn small primary", href: `#/${guildId}/settings` }, "Open settings")), h("ul", { class: "todo" }, left.map((s) => h("li", {}, h("b", {}, SETTING_NAMES[s.key] ?? s.key), `: ${s.desc}`)))),
            data.cases && h("div", { class: "two" }, h("section", { class: "box" }, h("h2", {}, "Moderation, last 30 days"), activityChart(data.cases.days)),
                h("section", { class: "box" }, h("h2", {}, "By type"), Object.keys(data.cases.types).length ? h("ul", { class: "lines" }, Object.entries(data.cases.types).sort((a, b) => b[1] - a[1]).map(([type, n]) => h("li", {}, type, h("strong", {}, n)))) : h("p", { class: "muted" }, "No cases in the last 30 days."))),
            data.cases && h("section", { class: "box" }, h("div", { class: "row spread" }, h("h2", {}, "Latest cases"), h("a", { href: `#/${guildId}/cases` }, "See all")), table(["Case", "Member", "By", "Reason", "When"], data.cases.recent.map((c) => row(h("span", { class: `tag ${caseTone(c.type)}` }, `#${c.id} ${c.type}`), person(data.people, c.user_id), person(data.people, c.mod_id), h("td", { class: "long" }, c.reason), when(c.created))), "No cases yet. Quiet is good."))];
    } },

    cases: { label: "Cases", show: () => can("history"), async draw() {
        const state = { search: "", type: "" };
        const body = h("div", { class: "box" });
        const types = h("select", { "aria-label": "Type of case", onchange: ({ target }) => { state.type = target.value; load(); } }, h("option", { value: "" }, "Every type"));
        let all = [];
        let turn = 0;
        async function load(before) {
            const mine = ++turn;
            const data = await bot("cases", { ...state, ...(before && { before }) }).catch((error) => { toast(error.message, true); return null; });
            if (!data || mine !== turn) return;
            if (types.length === 1) types.append(...data.types.map((t) => h("option", { value: t }, t)));
            all = before ? [...all, ...data.cases.map((c) => [c, data.people])] : data.cases.map((c) => [c, data.people]);
            body.replaceChildren(table(["Case", "Member", "By", "Reason", "When", ""], all.map(([c, people]) => row(h("span", { class: `tag ${caseTone(c.type)}` }, `#${c.id} ${c.type}`), person(people, c.user_id), person(people, c.mod_id), h("td", { class: "long" }, c.reason), when(c.created),
                h("div", { class: "acts" }, can("reason") && btn("Edit reason", () => openCommand("reason", { heading: `Edit case #${c.id}`, preset: { number: String(c.id), reason: c.reason }, after: load })), c.type === "Warn" && c.active === 1 && can("delwarn") && btn("Remove", () => openCommand("delwarn", { heading: `Remove warning #${c.id}`, preset: { case_number: String(c.id) }, after: load }))))), state.search || state.type ? "No cases match." : "No cases yet."),
                ...(data.more ? [btn("Show more", () => load(data.cases.at(-1).id))] : []));
        }
        let timer;
        await load();
        return [title("Cases", ["warn", "mute", "kick", "ban"].filter(can).map((n) => btn(n[0].toUpperCase() + n.slice(1), () => openCommand(n, { after: load })))),
            h("div", { class: "filters" }, h("input", { type: "search", placeholder: "Reason, case number or user ID", "aria-label": "Search cases", oninput: ({ target }) => { clearTimeout(timer); timer = setTimeout(() => { state.search = target.value; load(); }, 300); } }), types), body];
    } },

    tickets: { label: "Tickets", show: () => can("tickets"), async draw() {
        const body = h("div", { class: "box" });
        const tabs = h("div", { class: "tabs", role: "group", "aria-label": "Show" });
        async function load(status) {
            tabs.replaceChildren(...[["open", "Open"], ["closed", "Closed"], ["deleted", "Archived"]].map(([key, label]) => h("button", { class: "chip", type: "button", "aria-pressed": String(key === status), onclick: () => load(key) }, label)));
            const data = await bot("tickets", { status }).catch((error) => { toast(error.message, true); return null; });
            if (!data) return;
            const again = () => load(status);
            const order = ["urgent", "high", "normal", "low"];
            const act = (t, name, label, heading, preset) => can(name) && btn(label, () => openCommand(name, { heading, channelId: t.channel_id, preset, after: again }));
            const now = (t, name, label) => can(name) && btn(label, async ({ currentTarget }) => { currentTarget.disabled = true; try { toast((await run(name, {}, t.channel_id)).text); } catch (error) { toast(error.message, true); } again(); });
            const more = (t) => {
                const items = [["priority", "Set priority", { level: t.priority }], ["transfer", "Transfer"], ["move", "Change type"], ["add", "Add someone"], ["closerequest", "Ask to close"], ["rename", "Rename"], ["transcript", "Transcript"]].filter(([n]) => can(n));
                return items.length > 0 && h("select", { "aria-label": `More for ticket #${t.id}`, onchange: ({ target }) => {
                    const [name, label, preset] = items[target.selectedIndex - 1];
                    target.selectedIndex = 0;
                    openCommand(name, { heading: `${label}: ticket #${t.id}`, channelId: t.channel_id, preset, after: again });
                } }, h("option", {}, "More"), items.map(([, label]) => h("option", {}, label)));
            };
            const sorted = data.tickets.toSorted((a, b) => (status === "open" ? order.indexOf(a.priority) - order.indexOf(b.priority) : 0) || b.id - a.id);
            body.replaceChildren(table(["Ticket", "From", "Priority", "With", status === "open" ? "Last message" : "Closed", ""], sorted.map((t) => row([h("b", {}, `#${t.id}`), ` ${t.type}`], person(data.people, t.user_id), h("span", { class: `tag ${PRIORITY[t.priority]}` }, t.priority), person(data.people, t.claimed_by), h("td", {}, when(status === "open" ? t.last_activity : t.closed ?? t.last_activity), t.rating ? ` · ${t.rating} ★` : ""),
                h("div", { class: "acts" }, status === "open" ? [t.claimed_by ? now(t, "unclaim", "Unclaim") : now(t, "claim", "Claim"), more(t), act(t, "close", "Close", `Close ticket #${t.id}`)]
                    : status === "closed" ? [now(t, "reopen", "Reopen"), act(t, "transcript", "Transcript", `Transcript of #${t.id}`), act(t, "delete", "Delete", `Delete ticket #${t.id}`)] : null, status !== "deleted" && h("a", { class: "btn small quiet", href: `https://discord.com/channels/${guildId}/${t.channel_id}`, target: "_blank", rel: "noopener" }, "View")))),
                { open: "No open tickets. You're all caught up.", closed: "No closed tickets waiting to be deleted.", deleted: "No archived tickets yet." }[status]));
        }
        await load("open");
        return [title("Tickets", can("ticketpanel") && btn("Post a panel", () => openCommand("ticketpanel", { heading: "Post the ticket panel" })), can("ticketstats") && btn("Stats", () => openCommand("ticketstats", { heading: "Ticket stats" })), can("ticketblock") && btn("Block someone", () => openCommand("ticketblock", { heading: "Block from tickets" }))), tabs, body];
    } },

    staff: { label: "Staff", show: () => can("infractions"), async draw() {
        const data = await bot("staff");
        const review = (l, approve) => btn(approve ? "Approve" : "Deny", async ({ currentTarget }) => {
            currentTarget.disabled = true;
            try { await bot("reviewLeave", { id: l.id, approve }); toast(approve ? "Leave approved." : "Leave denied."); } catch (error) { toast(error.message, true); }
            render();
        }, approve ? "primary" : "quiet");
        return [title("Staff", ["promote", "demote", "infract"].filter(can).map((n) => btn({ promote: "Promote", demote: "Demote", infract: "Record infraction" }[n], () => openCommand(n)))),
            h("section", { class: "box" }, h("h2", {}, "Leave"), table(["Who", "Length", "Reason", "Status", ""], data.leave.map((l) => row(person(data.people, l.user_id), duration(l.duration), h("td", { class: "long" }, l.reason), l.status === "active" ? h("span", { class: "tag ok" }, "Until ", new Date(l.ends).toLocaleDateString()) : h("span", { class: "tag warn" }, "Waiting"), h("div", { class: "acts" }, l.status === "pending" && data.canReview && [review(l, true), review(l, false)]))), "Nobody is on leave or waiting for an answer.")),
            h("section", { class: "box" }, h("h2", {}, "Infractions"), table(["Infraction", "Who", "By", "Reason", "When", ""], data.infractions.map((r) => row(h("span", { class: `tag ${r.active ? "bad" : ""}` }, `#${r.id} ${r.type}${r.active ? "" : " (removed)"}`), person(data.people, r.user_id), person(data.people, r.mod_id), h("td", { class: "long" }, r.reason), when(r.created), h("div", { class: "acts" }, r.active === 1 && can("uninfract") && btn("Remove", () => openCommand("uninfract", { heading: `Remove infraction #${r.id}`, preset: { number: String(r.id) } }))))), "No infractions.")),
            h("section", { class: "box" }, h("h2", {}, "History"), table(["What", "Who", "By", "Details", "When"], data.log.map((r) => row(r.action, person(data.people, r.user_id), person(data.people, r.actor_id), h("td", { class: "long" }, r.detail.replace(/\*\*/g, "")), when(r.created))), "No staff history yet."))];
    } },

    announce: { label: "Announce", show: () => can("say") || can("embed"), async draw() {
        const useEmbed = h("input", { type: "checkbox", checked: can("embed"), disabled: !can("embed") || !can("say") });
        const where = channelSelect("a-where", true);
        const heading = h("input", { id: "a-title", type: "text", maxlength: 200 });
        const text = h("textarea", { id: "a-text", rows: 7, maxlength: 1900, required: true });
        const titleField = h("div", { class: "field" }, h("label", { for: "a-title" }, "Title"), heading);
        const ping = h("select", { id: "a-ping" }, h("option", { value: "" }, "Nobody"), h("option", { value: "everyone" }, "@everyone"), h("option", { value: "here" }, "@here (people online now)"),
            h("optgroup", { label: "A role" }, kit.roles.filter((r) => !r.managed).map((r) => h("option", { value: r.id }, `@${r.name}`))));
        const pingName = () => (ping.value === "here" ? "@here" : ping.selectedOptions[0].textContent);
        const preview = h("div", { class: "discord" });
        const show = () => {
            send.textContent = ping.value ? `Post and ping ${pingName()}` : "Post message";
            titleField.hidden = !useEmbed.checked;
            heading.required = useEmbed.checked;
            const body = text.value || "Your message shows up here.";
            preview.replaceChildren(h("div", { style: "padding:20px" }, h("div", { class: "message" }, h("div", { class: "face" }, h("img", { src: "assets/icon.svg", alt: "" })), h("div", {}, h("header", {}, "Piroma", h("span", { class: "app-tag" }, "APP")), ping.value && h("div", {}, h("span", { class: "mention" }, pingName())), useEmbed.checked ? embedView({ title: heading.value || "Your title", description: body }, names()) : h("div", { style: "white-space:pre-line" }, body)))));
        };
        const send = h("button", { class: "btn primary", type: "submit" }, "Post message");
        const form = h("form", { class: "box", oninput: show, onsubmit: async (event) => {
            event.preventDefault();
            send.disabled = true;
            try {
                await run(useEmbed.checked ? "embed" : "say", { channel: where.value, text: text.value, ...(useEmbed.checked && { title: heading.value.replace(/\|/g, "/") }) }, where.value, ping.value);
                toast("Posted.");
                text.value = "";
                heading.value = "";
                ping.value = "";
                show();
            } catch (error) { toast(error.message, true); }
            send.disabled = false;
        } }, h("div", { class: "field" }, h("label", { for: "a-where" }, "Channel"), where), h("label", { class: "check" }, useEmbed, "Use an embed with a title"), titleField, h("div", { class: "field" }, h("label", { for: "a-text" }, "Message"), text),
            kit.locked?.pings && h("p", { class: "muted" }, `Pinging people from here needs ${kit.locked.pings}. `, h("a", { href: "premium.html" }, "See plans")),
            kit.canPing && h("div", { class: "field" }, h("label", { for: "a-ping" }, "Who to ping"), ping, h("small", { class: "muted" }, "Typing @everyone or a role in the message doesn't notify anyone. Choose it here instead.")), h("div", {}, send));
        show();
        return [title("Announce"), h("p", { class: "muted" }, "Post as Piroma. The server log records who sent it."), h("div", { class: "two" }, form, h("div", { class: "stack" }, h("h2", {}, "Preview"), preview))];
    } },

    customize: { label: "Customize", show: () => kit.looks === true, async draw() {
        const data = await bot("looks");
        const HINTS = { ticketpanel: "The message people press to open a ticket.", ticket: "The card at the top of each new ticket. A ticket type’s own opening message replaces the text here.", verifypanel: "The message people press to link their Roblox account.", welcome: "Posted when someone joins. Off until you choose a channel.", goodbye: "Posted when someone leaves. Off until you choose a channel." };
        const greets = (name) => name === "welcome" || name === "goodbye";
        const LABELS = { title: "Title", text: "Text", button: "Button", footer: "Small text at the bottom", color: "Color", picture: "Picture" };
        const drafts = Object.fromEntries(data.looks.map((l) => [l.name, { ...l.defaults, ...l.saved }]));
        const tabs = h("div", { class: "tabs", role: "group", "aria-label": "What to customize" });
        const body = h("div", {});
        const fill = (words) => words.replace(/\{server\}/gi, () => data.server).replace(/\{count\}/gi, () => String(data.count ?? "")).replace(/\{user\}/gi, () => `<@${session.user.id}>`);
        const people = names({ [session.user.id]: { name: session.user.username } });
        const fake = (label, tone = "") => h("button", { type: "button", class: tone, disabled: true }, label);
        const rule = () => h("hr", {});
        function draw(look, draft) {
            const picture = draft.picture === "none" ? null : draft.picture || `assets/discord/${look.art}.png`;
            const said = (key) => fill(draft[key]?.trim() || look.defaults[key]);
            const types = data.types.length ? data.types : [{ name: "General support", description: "" }];
            const middle = look.name === "ticketpanel" ? [cardText(`## ${said("title")}\n${said("text")}`, people), rule(), types.length > 5 ? h("div", { class: "discord-pick" }, "What do you need?")
                : types.map((t) => h("div", { class: "discord-row" }, h("div", {}, h("b", {}, /^<a?:/.test(t.emoji ?? "") ? "" : t.emoji && `${t.emoji} `, t.name), t.description && h("div", {}, t.description)), fake(said("button"), "blue")))]
                : look.name === "ticket" ? [cardText(`## ${types[0].name}\n${said("text")}`, people), rule(), cardText(`### Ticket\n**Status:** Open\n**Handled by:** Nobody yet\n**Priority:** Normal`, people), rule(), h("div", { class: "discord-buttons" }, fake("Claim", "go"), fake("Close", "stop"))]
                    : greets(look.name) ? h("div", { class: "discord-row top" }, cardText(`## ${said("title")}\n${look.name === "goodbye" ? said("text").replaceAll(`<@${session.user.id}>`, `**${session.user.username}**`) : said("text")}`, people), h("img", { class: "discord-avatar", src: session.user.avatar ?? "assets/icon.svg", alt: "" }))
                        : [cardText(`## ${said("title")}\n${said("text")}`, people), rule(), h("div", { class: "discord-buttons" }, fake(said("button"), "go"))];
            const small = draft.footer.trim() && draft.footer.trim().toLowerCase() !== "none" && cardText(`-# ${fill(draft.footer.trim())}`, people);
            return h("div", { class: "discord" }, h("div", { style: "padding:20px" }, h("div", { class: "message" }, h("div", { class: "face" }, h("img", { src: "assets/icon.svg", alt: "" })), h("div", {}, h("header", {}, "Piroma", h("span", { class: "app-tag" }, "APP")),
                h("div", { class: "embed card", style: `border-left-color:${draft.color}` }, picture && (/^(https:|assets)/.test(picture) ? h("img", { src: picture, alt: "", referrerpolicy: "no-referrer", onerror: ({ target }) => target.replaceWith(h("p", { class: "fine" }, "That picture didn’t load. Check the link.")) }) : h("p", { class: "fine" }, "Your picture shows here.")), middle, small)))));
        }
        function open(name) {
            const look = data.looks.find((l) => l.name === name);
            const draft = drafts[name];
            tabs.replaceChildren(...data.looks.map((l) => h("button", { class: "chip", type: "button", "aria-pressed": String(l === look), onclick: () => open(l.name) }, l.label)));
            const shown = h("div", {});
            const show = () => shown.replaceChildren(draw(look, draft));
            const text = (key) => {
                const attrs = { id: `c-${key}`, maxlength: data.limits[key], value: key === "footer" && draft.footer === "none" ? "" : draft[key], placeholder: look.defaults[key], oninput: ({ target }) => { draft[key] = target.value; show(); } };
                return h("div", { class: "field" }, h("label", { for: `c-${key}` }, LABELS[key]), key === "text" ? h("textarea", { ...attrs, rows: 7 }) : h("input", { ...attrs, type: "text", placeholder: key === "footer" ? "Nothing" : attrs.placeholder }));
            };
            const link = h("input", { type: "url", "aria-label": "Link to your picture", placeholder: "https://", maxlength: data.limits.picture, value: draft.picture === "none" ? "" : draft.picture, oninput: ({ target }) => { draft.picture = target.value.trim() || "https://"; show(); } });
            const mode = h("select", { id: "c-picture", onchange: ({ target }) => { draft.picture = { own: link.value.trim() || "https://", none: "none" }[target.value] ?? ""; link.hidden = target.value !== "own"; show(); } },
                [["", "Piroma’s picture"], ["own", "My own"], ["none", "No picture"]].map(([v, t]) => h("option", { value: v, selected: v === (draft.picture === "none" ? "none" : draft.picture ? "own" : "") }, t)));
            link.hidden = mode.value !== "own";
            const problem = h("p", { class: "error-message", role: "alert" });
            const save = h("button", { class: "btn primary", type: "submit" }, "Save");
            const form = h("form", { class: "box", novalidate: true, onsubmit: async (event) => {
                event.preventDefault();
                save.disabled = true;
                problem.textContent = "";
                // Emptying the small text means there shouldn't be any. Emptying anything else brings back Piroma's.
                const values = { ...draft, footer: draft.footer.trim() || (look.defaults.footer ? "none" : "") };
                try {
                    const { updated } = await bot("setLook", { name, values });
                    toast(updated ? `Saved. ${updated} posted ${updated === 1 ? "panel" : "panels"} updated.` : "Saved.");
                } catch (error) { problem.textContent = error.message; }
                save.disabled = false;
            } }, h("p", { class: "muted" }, HINTS[name]), ["title", "text", "button", "footer"].filter((key) => key in look.defaults).map(text),
                h("small", { class: "muted" }, `Write {server} for your server’s name${name === "ticket" ? ", or {user} for whoever opened the ticket" : greets(name) ? `, {user} for ${name === "welcome" ? "a mention of whoever joined" : "the name of whoever left"}, or {count} for your member count` : ""}. Put ** around words to make them bold.`),
                h("div", { class: "field" }, h("label", { for: "c-color" }, LABELS.color), h("input", { id: "c-color", type: "color", value: draft.color.toLowerCase(), oninput: ({ target }) => { draft.color = target.value; show(); } }), name === "ticket" && h("small", {}, "Low, high and urgent tickets keep their own colors.")),
                h("div", { class: "field" }, h("label", { for: "c-picture" }, LABELS.picture), mode, link), problem,
                h("div", { class: "row" }, save, btn("Use Piroma’s own", () => { Object.assign(draft, look.defaults); open(name); toast("Back to Piroma’s own. Save to keep it."); }), can(name) && btn(greets(name) ? "Choose a channel or test" : "Post in a channel", () => openCommand(name, { heading: { ticketpanel: "Post the ticket menu", verifypanel: "Post the verification panel", welcome: "Welcome channel", goodbye: "Goodbye channel" }[name], after: () => {} }))));
            show();
            body.replaceChildren(h("div", { class: "two even" }, form, h("div", { class: "stack" }, h("h2", {}, "Preview"), shown)));
        }
        open("ticketpanel");
        return [title("Customize"), h("p", { class: "muted" }, "Make Piroma’s messages match your server. Panels you’ve already posted update when you save."), tabs, body];
    } },

    settings: { label: "Settings", show: () => can("config"), async draw() {
        const data = await bot("settings");
        const changed = new Map();
        const bar = h("div", { class: "save-bar", hidden: true });
        const GROUPS = { "Who’s staff": ["adminrole", "modrole", "staffrole"], Logs: ["modlog", "serverlog", "stafflog", "ticketlog", "promotions", "infractions", "loachannel"], Tickets: ["ticketcategory", "ticketlimit", "ticketping", "ticketautoclose", "ticketdelete"], "Members and roles": ["verifiedrole", "unverifiedrole", "loarole", "nickname"], "Welcome messages": ["welcomechannel", "goodbyechannel"], Commands: ["prefix"] };
        const boxes = Object.entries(GROUPS).map(([group, keys]) => h("section", { class: "box", style: "gap:4px" }, h("h2", { style: "margin-bottom:8px" }, group), keys.map((key) => {
            const s = data.settings.find((x) => x.key === key);
            if (!s) return null;
            const id = `s-${key}`;
            const old = s.kind === "duration" && s.value ? duration(s.value) : s.value ?? "";
            const input = s.kind === "role" ? roleSelect(id, false, old, "Not set") : s.kind === "channel" ? channelSelect(id, false, old, kit.channels, "Not set") : s.kind === "category" ? channelSelect(id, false, old, kit.categories, "Not set")
                : s.kind === "switch" ? h("select", { id }, [["", "Default (on)"], ["on", "On"], ["off", "Off"]].map(([v, t]) => h("option", { value: v, selected: v === old }, t)))
                    : s.kind === "number" ? h("input", { id, type: "number", min: 1, max: 10, value: old, placeholder: "1" }) : h("input", { id, type: "text", value: old, placeholder: { prefix: "!", ticketdelete: "1d", ticketautoclose: "Off, or 3d" }[key] ?? "Not set", maxlength: 200 });
            // A role or channel that was deleted, or that you can't see, shouldn't look unset.
            if (old && ["role", "channel", "category"].includes(s.kind) && input.value !== old) input.append(h("option", { value: old, selected: true }, "Deleted or hidden from you"));
            const locked = !data.owner && ["adminrole", "modrole", "staffrole"].includes(key);
            // Without the right plan it can still be cleared, so only an empty one is closed off.
            const plan = key === "ticketautoclose" && kit.locked?.autoclose;
            input.disabled = locked || Boolean(plan && !old);
            const problem = h("p", { class: "problem", role: "alert", hidden: true });
            input.addEventListener("input", () => {
                if (input.value.trim() === String(old)) changed.delete(key); else changed.set(key, { value: input.value.trim(), problem, kind: s.kind });
                problem.hidden = true;
                bar.hidden = !changed.size;
                count.textContent = `${changed.size} unsaved ${changed.size === 1 ? "change" : "changes"}`;
            });
            return h("div", { class: "setting" }, h("label", { for: id }, SETTING_NAMES[key] ?? key, h("small", {}, locked ? "Only the server owner can change this." : plan ? `${plan} feature. ${old ? "This is saved but not running." : "Closes tickets that go quiet."}` : `${s.desc}.`)), input, problem);
        })));
        const count = h("span", { role: "status" });
        const save = h("button", { class: "btn small primary", type: "button", onclick: async () => {
            save.disabled = true;
            let failed = 0;
            for (const [key, { value, problem, kind }] of [...changed]) {
                // "off" clears a setting, except for switches, where it's a real value.
                try { await run("config", { setting: key, value: value || (kind === "switch" ? "on" : "off") }); changed.delete(key); } catch (error) { failed++; problem.textContent = error.message; problem.hidden = false; }
            }
            save.disabled = false;
            if (failed) { count.textContent = `${failed} couldn't be saved`; toast("Some settings need another look.", true); } else { toast("Settings saved."); render(); }
        } }, "Save changes");
        bar.append(count, h("div", { class: "row" }, btn("Discard", render), save));
        return [title("Settings"), boxes, bar];
    } },

    automod: { label: "Automod", show: () => can("automod"), async draw() {
        const { automod: rules } = await bot("settings");
        if (!rules) throw new Error("You need access to the config command to see these rules. (PIR-101)");
        const closed = Boolean(kit.locked?.automod);
        const flip = (key, label, about) => h("div", { class: "setting" }, h("label", { for: `am-${key}` }, label, h("small", {}, about)), h("select", { id: `am-${key}`, disabled: closed && !rules[key], onchange: ({ target }) => quick(target, "automod", { rule: key, value: target.value }) }, ["on", "off"].map((v) => h("option", { value: v, selected: (v === "on") === rules[key] }, v === "on" ? "On" : "Off"))));
        const word = h("input", { type: "text", "aria-label": "Word or phrase to block", placeholder: "Add a word or phrase", maxlength: 60, required: true });
        return [title("Automod"), h("p", { class: "muted" }, "Staff are exempt from all of these."), planNote("automod", "Rules you’ve set are kept, but none are running. You can still turn them off."), h("section", { class: "box", style: "gap:0" }, flip("invites", "Remove server invites", "Links to other Discord servers."), flip("spam", "Stop spam", "Six messages in five seconds. The member is muted for five minutes."),
            h("div", { class: "setting" }, h("label", { for: "am-mentions" }, "Limit mentions", h("small", {}, "Removes messages with this many mentions or more.")), h("select", { id: "am-mentions", disabled: closed && !rules.mentions, onchange: ({ target }) => quick(target, "automod", { rule: "mentions", value: target.value }) }, h("option", { value: "off" }, "Off"), [...new Set([2, 3, 4, 5, 8, 10, 15, 20, rules.mentions])].filter(Boolean).sort((a, b) => a - b).map((n) => h("option", { value: n, selected: n === rules.mentions }, `${n} mentions`))))),
        h("section", { class: "box" }, h("h2", {}, "Blocked words"), rules.words.length ? h("div", { class: "words" }, rules.words.map((w) => h("span", { class: "tag" }, w, h("button", { type: "button", "aria-label": `Unblock ${w}`, onclick: ({ currentTarget }) => quick(currentTarget, "automod", { rule: "words", value: `remove ${w}` }) }, "×")))) : h("p", { class: "muted" }, "No words are blocked."),
            !closed && h("form", { class: "filters", onsubmit: (event) => { event.preventDefault(); quick(event.submitter, "automod", { rule: "words", value: `add ${word.value}` }); } }, word, h("button", { class: "btn", type: "submit" }, "Block word")))];
    } },

    roblox: { label: "Roblox", show: () => can("binds") && can("config"), async draw() {
        const { binds } = await bot("settings");
        const roles = names().roles;
        return [title("Roblox", [["bind", "Add a bind"], ["bindall", "Match every rank"], ["setgroup", "Set group"], ["verifypanel", "Post verify panel"], ["updateall", "Sync everyone"]].filter(([n]) => can(n)).map(([n, label]) => btn(label, () => openCommand(n, { heading: label })))),
            planNote("ranking", "Promoting, demoting and setting Roblox group ranks. Verification and matching ranks to roles are free."),
            h("section", { class: "box" }, h("h2", {}, "Ranks and roles"), table(["Group", "Rank", "Discord role", ""], binds.map((b) => row(b.group_id, b.min_rank === b.max_rank ? b.min_rank : `${b.min_rank} to ${b.max_rank}`, roles[b.role_id] ?? "Deleted role", h("div", { class: "acts" }, can("unbind") && btn("Remove", () => openCommand("unbind", { heading: `Remove bind #${b.id}`, preset: { bind_id: String(b.id) } }))))), "No ranks are matched to roles yet. Set your group first, then match every rank.")),
            h("section", { class: "box" }, h("h2", {}, "Look someone up"), h("div", { class: "row" }, [["roblox", "Roblox profile"], ["reverse", "Find their Discord"], ["joinrequests", "Join requests"], ["setrank", "Set a rank"], ["update", "Sync one member"]].filter(([n]) => can(n) && !(n === "setrank" && kit.locked?.ranking)).map(([n, label]) => btn(label, () => openCommand(n, { heading: label })))))];
    } },

    access: { label: "Access", show: (server) => server.level === "Owner", async draw() {
        const data = await bot("access");
        const line = (target, label, about, rule, normal) => {
            const level = h("select", { "aria-label": `Who can use ${label}` }, h("option", { value: "" }, normal === undefined ? "Each command’s default" : `Default (${LEVELS[normal]})`), LEVELS.map((name, i) => h("option", { value: i, selected: rule?.level === i }, i === 4 ? "Only people I pick" : i ? `${name} and above` : name)));
            const off = h("select", { "aria-label": `Is ${label} on` }, [["", "Default"], ["on", "On"], ["off", "Off"]].map(([v, t]) => h("option", { value: v, selected: v === (rule?.off === true ? "off" : rule?.off === false ? "on" : "") }, t)));
            const save = async ({ target: changedField }) => {
                changedField.disabled = true;
                try { await bot("setAccess", { target, level: level.value === "" ? null : Number(level.value), off: off.value === "" ? null : off.value === "off" }); toast(`Saved access for ${label}.`); } catch (error) { toast(error.message, true); render(); }
                changedField.disabled = false;
            };
            level.addEventListener("change", save);
            off.addEventListener("change", save);
            const picked = (rule?.allow ?? 0) + (rule?.deny ?? 0);
            return row(h("td", { class: "long" }, h("b", {}, label), h("div", { class: "muted" }, about, picked ? ` ${rule.allow} allowed and ${rule.deny} blocked by name.` : "")), level, off);
        };
        return [title("Access"), h("p", { class: "muted" }, "Choose who can use each command. A command’s own setting beats its category’s. To allow or block one role or person, use /access in Discord."),
            data.categories.map((c, i) => h("details", { class: "box", open: i === 0, style: "display:block" }, h("summary", {}, h("b", {}, c.name)), table(["Command", "Who can use it", "On or off"], [line(`cat:${c.name}`, `All ${c.name}`, "Every command below without its own setting.", c.rule), ...data.commands.filter((x) => x.category === c.name).map((x) => line(`cmd:${x.name}`, x.name, `${x.desc}.`, x.rule, x.level))], ""))),
        ];
    } },

    team: { label: "Team", show: () => kit.team === true, async draw() {
        const data = await bot("team");
        const TEAM_LEVELS = [[1, "Staff"], [2, "Moderator"], [3, "Admin"]];
        const levels = (attrs, chosen) => h("select", attrs, TEAM_LEVELS.map(([v, t]) => h("option", { value: v, selected: v === chosen }, t)));
        const save = async (memberId, level, done) => {
            try { await bot("setTeam", { memberId, level }); toast(done); } catch (error) { toast(error.message, true); }
            render();
        };
        const who = memberPicker("t-who", true);
        const level = levels({ id: "t-level" }, 1);
        const add = h("button", { class: "btn primary", type: "submit" }, "Add to team");
        const form = h("form", { class: "box", onsubmit: async (event) => {
            event.preventDefault();
            if (who.missing) { toast(who.missing, true); return; }
            add.disabled = true;
            await save(who.value, Number(level.value), "Added. They can sign in now.");
        } }, h("h2", {}, "Add someone"), h("div", { class: "field" }, h("label", { for: "t-who" }, "Member"), who.node), h("div", { class: "field" }, h("label", { for: "t-level" }, "Level"), level,
            h("small", { class: "muted" }, "Staff handle tickets. Moderators also see cases and moderate. Admins also change settings and post announcements.")), h("div", {}, add));
        const remove = (t) => {
            const dialog = h("dialog", { class: "form-dialog", "aria-label": "Remove from team" }, h("form", { method: "dialog", onsubmit: () => save(t.user_id, 0, "Removed from the team.") }, h("h2", {}, `Remove ${nameOf(data.people, t.user_id)}?`), h("p", { class: "muted" }, "They lose this access straight away. Anything their Discord roles allow stays."),
                h("div", { class: "foot-row" }, h("button", { class: "btn quiet", type: "button", onclick: () => dialog.close() }, "Cancel"), h("button", { class: "btn danger", type: "submit" }, "Remove"))));
            dialog.addEventListener("close", () => dialog.remove());
            document.body.append(dialog);
            dialog.showModal();
        };
        return [title("Team"), h("p", { class: "muted" }, "Give people access to this dashboard without giving them a staff role. It only counts here, not in Discord. Anyone with a staff, moderator or admin role already has access."),
            planNote("team", "People you’ve added are kept, but their access is paused.") ?? form,
            h("section", { class: "box" }, h("h2", {}, "People you’ve added"), table(["Who", "Level", "Added by", "When", ""], data.team.map((t) => row(person(data.people, t.user_id),
                t.active && kit.locked?.team ? h("span", { class: "tag warn" }, `${LEVELS[t.level]}, paused`) : t.active ? levels({ "aria-label": `Level for ${nameOf(data.people, t.user_id)}`, onchange: ({ target }) => save(t.user_id, Number(target.value), "Level changed.") }, t.level) : h("span", { class: "tag warn" }, "Left the server, no access"),
                person(data.people, t.added_by), when(t.created), h("div", { class: "acts" }, btn("Remove", () => remove(t))))), "Nobody yet. Add someone above and they can sign in with Discord.")),
            h("p", { class: "muted" }, "Discord’s role order still applies: nobody can warn, mute or ban someone whose highest role is level with theirs or above it. Only you can change the team.")];
    } },

    run: { label: "All commands", show: () => true, async draw() {
        const list = h("div", { class: "stack", style: "gap:26px" });
        const show = (text = "") => {
            const found = kit.commands.filter((c) => !c.inTicket && `${c.name} ${c.desc}`.toLowerCase().includes(text.toLowerCase().replace("/", "")));
            const groups = Map.groupBy ? Map.groupBy(found, (c) => c.category) : new Map([["Commands", found]]);
            list.replaceChildren(...(found.length ? [...groups].map(([name, items]) => h("section", { class: "stack" }, h("h2", {}, name), h("div", { class: "run-list" }, items.map((c) => h("button", { type: "button", onclick: () => openCommand(c.name) }, h("b", {}, `/${c.name}`), h("span", {}, c.desc)))))) : [h("p", { class: "empty" }, "No commands match.")]));
        };
        show();
        return [title("All commands"), h("p", { class: "muted" }, "Everything you can use in this server. Commands run as you, and the bot checks your permissions each time."), h("input", { type: "search", placeholder: "Search your commands", "aria-label": "Search your commands", oninput: ({ target }) => show(target.value) }), list];
    } },

    logs: { label: "Bot logs", show: () => session.owner, async draw() {
        const { logs } = await http("/api/owner/logs?limit=200");
        return [title("Bot logs", can("status") && btn("Change bot status", () => openCommand("status", { heading: "Change bot status" })), h("a", { class: "btn small quiet", href: "admin.html" }, "Website settings"), btn("Refresh", render)), h("p", { class: "muted" }, "Dashboard activity from every server. Only you can see this."),
            h("section", { class: "box" }, table(["When", "Level", "Message"], logs.map((l) => row(when(Date.parse(l.created_at)), h("span", { class: `tag ${{ error: "bad", warn: "warn" }[l.level] ?? ""}` }, l.level), h("td", { class: "long" }, l.message))), "Nothing logged yet."))];
    } }
};

/* ---- Frame, sign-in and moving around ---- */
const gate = (heading, text, ...actions) => main.replaceChildren(h("div", { class: "gate" }, h("h1", {}, heading), h("p", { class: "lead" }, text), h("div", { class: "row" }, actions)));
function signIn(note, local = session?.local) {
    if (local) { gate("Open your private link", "The dashboard is running on this computer. Use the link shown in its terminal window to sign in."); return; }
    gate("Your server, from the browser", note ?? "Sign in to see every server you help run. Piroma only learns your Discord name and ID.", h("a", { class: "btn primary", href: `${BOT_API_BASE_URL}/auth/discord` }, "Continue with Discord"), h("a", { class: "btn quiet", href: "preview.html" }, "Try the demo"));
}
async function signOut() {
    try { await http("/auth/logout", {}); session = { local: session.local }; signIn(); } catch (error) { toast(error.message, true); }
}

async function render() {
    const mine = ++drawing;
    const [, id, name = "overview"] = location.hash.split("/");
    const server = servers.find((s) => s.id === id) ?? servers[0];
    if (server.id !== guildId || !kit) {
        guildId = server.id;
        kit = null;
        try { kit = await bot("commands"); } catch (error) {
            if (mine === drawing && session) gate("That server didn’t load", error.message, btn("Try again", render, "primary"), servers.length > 1 && h("a", { class: "btn small quiet", href: `#/${servers.find((s) => s.id !== server.id).id}/overview` }, "Open another server"));
            return;
        }
        if (mine !== drawing) return;
    }
    const allowed = Object.entries(PAGES).filter(([, p]) => p.show(server));
    const [key, page] = allowed.find(([k]) => k === name) ?? allowed[0];
    let view = main.querySelector(".view");
    const moved = view?.dataset.page !== `${guildId}/${key}`;
    if (!view) view = h("div", { class: "view" });
    const picker = h("select", { "aria-label": "Server", onchange: ({ target }) => { location.hash = `#/${target.value}/${key}`; } }, servers.map((s) => h("option", { value: s.id, selected: s.id === guildId }, s.name)));
    main.replaceChildren(h("div", { class: "app" }, h("aside", { class: "side" }, picker, h("nav", { "aria-label": "Dashboard" }, allowed.map(([k, p]) => h("a", { href: `#/${guildId}/${k}`, "aria-current": k === key && "page" }, p.label))),
        h("div", { class: "me" }, h("span", {}, h("b", {}, session.user.username), h("br"), h("span", { class: "muted" }, `${server.level} here`)), btn("Sign out", signOut))), view));
    document.title = `${page.label}, ${server.name} | Piroma`;
    view.dataset.page = `${guildId}/${key}`;
    if (moved) { view.replaceChildren(h("p", { class: "muted", role: "status" }, "Loading…")); window.scrollTo(0, 0); }
    try {
        const content = await page.draw();
        if (mine === drawing) view.replaceChildren(...content.flat(Infinity).filter(Boolean));
    } catch (error) {
        if (mine === drawing && session) view.replaceChildren(title(page.label), h("div", { class: "box" }, h("p", {}, error.message), h("div", {}, btn("Try again", render, "primary"))));
    }
}

async function start() {
    const login = new URLSearchParams(location.search).get("login");
    if (login) history.replaceState(null, "", location.pathname + location.hash);
    try {
        session = await http("/api/session");
    } catch (error) {
        gate("The dashboard is offline", `${error.message} Piroma’s commands still work in Discord.`, btn("Try again", start, "primary"), h("a", { class: "btn small quiet", href: "status.html" }, "Check status"));
        return;
    }
    if (!session.authenticated) {
        signIn({ failed: "Discord sign-in didn’t work. Try again. (PIR-808)", offline: "Piroma isn’t connected right now, so sign-in is unavailable. Try again in a few minutes. (PIR-802)", cancelled: "You cancelled the sign-in. Try again whenever you’re ready. (PIR-809)" }[login], session.local);
        return;
    }
    try {
        const data = await bot("servers");
        servers = data.servers;
        if (data.me) session.user.username = data.me.name;
    } catch (error) {
        if (session) gate("Piroma isn’t answering", error.message, btn("Try again", start, "primary"), btn("Sign out", signOut));
        return;
    }
    if (!servers.length) {
        gate("No servers yet", "You’re signed in, but no server with Piroma has given you access. Add it to your own server, or ask an owner to add you on their Team page.", h("a", { class: "btn primary", href: "support.html", "data-invite": true }, "Add Piroma"), btn("Check again", start), btn("Sign out", signOut));
        fetch(`${BOT_API_BASE_URL}/api/public/status`).then((r) => r.json()).then((s) => setInvite(s.clientId ?? undefined)).catch(() => setInvite());
        return;
    }
    await render();
}
window.addEventListener("hashchange", () => { if (session?.authenticated && servers.length) render(); });
start();
