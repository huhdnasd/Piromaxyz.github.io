import { h } from "./site.js";

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
export function ago(ms) {
    const seconds = Math.round((ms - Date.now()) / 1000);
    for (const [unit, size] of [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]]) {
        if (Math.abs(seconds) >= size) return RELATIVE.format(Math.round(seconds / size), unit);
    }
    return "just now";
}

const TOKEN = /\*\*([\s\S]+?)\*\*|`([^`]+)`|\|\|([^|]+)\|\||<@[!]?(\d+)>|<@&(\d+)>|<#(\d+)>|<t:(\d+)(?::(\w))?>|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;

/** Draws Discord's formatting as elements. `names` turns IDs into names. */
export function rich(text, names = {}) {
    const out = [];
    let last = 0;
    for (const m of String(text ?? "").matchAll(TOKEN)) {
        out.push(text.slice(last, m.index));
        last = m.index + m[0].length;
        if (m[1]) out.push(h("strong", {}, rich(m[1], names)));
        else if (m[2]) out.push(h("code", {}, m[2]));
        else if (m[3]) out.push(m[3]);
        else if (m[4]) out.push(h("span", { class: "mention" }, `@${names.users?.[m[4]] ?? m[4]}`));
        else if (m[5]) out.push(h("span", { class: "mention" }, `@${names.roles?.[m[5]] ?? "role"}`));
        else if (m[6]) out.push(h("span", { class: "mention" }, `#${names.channels?.[m[6]] ?? "channel"}`));
        else if (m[7]) out.push(m[8] === "R" ? ago(m[7] * 1000) : new Date(m[7] * 1000).toLocaleString());
        else out.push(h("a", { href: m[10], target: "_blank", rel: "noopener noreferrer" }, m[9]));
    }
    out.push(String(text ?? "").slice(last));
    return out;
}

export function embedView(embed, names) {
    const color = Number.isInteger(embed.color) ? `#${embed.color.toString(16).padStart(6, "0")}` : "#e8590c";
    return h("div", { class: "embed", style: `border-left-color:${color}` },
        embed.title && h("b", { class: "embed-title" }, rich(embed.title, names)), rich(embed.description, names),
        embed.fields?.length ? h("dl", {}, embed.fields.map((f) => h("div", { class: f.inline ? "" : "wide" }, h("dt", {}, f.name), h("dd", {}, rich(f.value, names))))) : null);
}

/** Card text, with Discord's headings and small print. */
export const cardText = (text, names) => h("div", {}, text.split("\n").map((line) => {
    const [, mark, words] = /^(#{1,3}|-#) (.*)$/.exec(line) ?? [null, "", line];
    return h("div", { class: { "#": "h2", "##": "h2", "###": "h3", "-#": "fine" }[mark] ?? "" }, words ? rich(words, names) : h("br"));
}));
