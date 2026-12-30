import { COMMANDS } from "./commands-data.js";
import { embedView } from "./discord-view.js";
import { h } from "./site.js";

const OK = 0x2f9e44;
const BAD = 0xe03131;
const names = { users: { 1: "you", 2: "noah" } };

/** A pretend Discord channel. The replies use the bot's real wording. Nothing leaves the page. */
export function startDemo(root) {
    const list = h("div", { class: "messages", role: "log", "aria-label": "Example Discord channel", tabindex: "0" });
    const input = h("input", { type: "text", placeholder: "Type / to see commands", "aria-label": "Type a command", autocomplete: "off", spellcheck: "false", maxlength: "200" });
    const menu = h("div", { class: "suggest", hidden: true });
    const title = h("b", {}, "# mod-chat");
    root.replaceChildren(h("div", { class: "discord-top" }, title, h("span", {}, "Example server")), list, h("form", { class: "composer" }, menu, input));

    let caseId = 41;
    let warnings = 0;
    let ticket = 0;
    let claimed = false;
    let choice = 0;

    const say = (who, ...body) => {
        const bot = who === "Piroma";
        list.append(h("div", { class: "message" }, h("div", { class: "face", "aria-hidden": "true" }, bot ? h("img", { src: "assets/icon.svg", alt: "" }) : who[0].toUpperCase()),
            h("div", {}, h("header", {}, who, bot && h("span", { class: "app-tag" }, "APP")), body)));
        while (list.children.length > 40) list.firstChild.remove();
        list.scrollTop = list.scrollHeight;
    };
    const reply = (embed, ...buttons) => say("Piroma", embedView(embed, names), buttons.length > 0 && h("div", { class: "discord-buttons" }, buttons));
    const good = (description) => reply({ description, color: OK });
    const bad = (description) => reply({ description, color: BAD });
    const button = (text, style, run) => h("button", { type: "button", class: style, onclick: ({ target }) => { target.parentElement.querySelectorAll("button").forEach((b) => { b.disabled = true; }); run(); } }, text);

    const who = (args) => (args[0] ?? "noah").replace(/^@/, "").slice(0, 32) || "noah";
    const why = (args, from) => args.slice(from).join(" ") || "No reason given";
    const lengthOk = (text) => /^(\d{1,6}[smhdw])+$/i.test(text ?? "");
    const inTicket = () => ticket > 0 || (bad("Use this inside a ticket. Try `/ticket` first."), false);
    const closeTicket = (reason) => {
        reply({ title: "Ticket closed", description: `Closed by <@1>.\n**Reason:** ${reason}\n\nThis channel will be deleted in 24 hours.` });
        say("Piroma", h("div", {}, "Your ticket in Example server was closed. How did we do?"), h("div", { class: "discord-buttons" }, [1, 2, 3, 4, 5].map((n) => button(`${n} ★`, "", () => good(`Thanks! You rated this ticket ${n} out of 5.`)))));
        ticket = -Math.abs(ticket);
        title.textContent = "# mod-chat";
    };
    const claim = () => { claimed = true; good("<@1> is handling this ticket."); };

    const ACTIONS = {
        warn: (a) => { warnings++; good(`Warned **${who(a)}** (case #${++caseId}, ${warnings} active).`); },
        warnings: () => reply({ title: "Warnings", description: warnings ? `<@2>\n\`#${caseId}\` **Warn** just now by <@1>` : "<@2>\nNo active warnings." }),
        mute: (a) => (lengthOk(a[1]) ? good(`Muted **${who(a)}** for ${a[1]} (case #${++caseId}).`) : bad("Give a length up to 28 days, such as `10m`, `2h` or `1d12h`.")),
        kick: (a) => good(`Kicked **${who(a)}** (case #${++caseId}).`),
        ban: (a) => good(`Banned **${who(a)}** (case #${++caseId}).`),
        tempban: (a) => (lengthOk(a[1]) ? good(`Banned **${who(a)}** for ${a[1]} (case #${++caseId}).`) : bad("Give a length such as `12h`, `7d` or `2w`.")),
        case: () => (caseId > 41 ? reply({ title: `Case #${caseId}`, description: "Your most recent action.", fields: [{ name: "Moderator", value: "<@1>", inline: true }, { name: "When", value: "just now", inline: true }] }) : bad("There's no case with that number.")),
        ticket: () => reply({ title: "Open a ticket", description: "Pick the option that fits. A private channel will open for you and the staff team.\n\n💬 **General support**: Questions and everyday help\n🚩 **Report a member**: Tell staff about a problem\n📝 **Appeal**: Ask staff to review a punishment" },
            ["💬 General support", "🚩 Report a member", "📝 Appeal"].map((type) => button(type, "blue", () => {
                ticket = Math.abs(ticket) + 1;
                claimed = false;
                title.textContent = `# ticket-${String(ticket).padStart(4, "0")}`;
                reply({ title: `${type.slice(3)} (#${ticket})`, description: "Thanks for getting in touch. Tell us what you need and a staff member will reply here." }, button("Claim", "go", claim), button("Close", "stop", () => closeTicket("No reason given")));
            }))),
        claim: () => { if (inTicket()) { if (claimed) bad("Already claimed by <@1>."); else claim(); } },
        priority: (a) => { if (inTicket()) reply(/^(low|normal|high|urgent)$/.test(a[0] ?? "") ? { description: `Priority is now **${a[0]}**.` } : { description: "Pick one of: low, normal, high, urgent.", color: BAD }); },
        close: (a) => { if (inTicket()) closeTicket(why(a, 0)); },
        verify: () => reply({ title: "Verify your Roblox account", description: "Link your Roblox account to get your roles in **Example server**. You only need to do this once for every server that uses Piroma." }, button("Verify with Roblox", "blue", () => good("In a real server, this opens Roblox's own sign-in page. Then your group rank becomes your Discord role."))),
        infract: (a) => (a.length > 2 ? good(`Recorded infraction #7 (${a[1]}) for **${who(a)}**. They have 1 active.`) : bad("Give a reason.")),
        automod: () => reply({ title: "Automod", description: "**invites:** on\n**spam:** on (6 messages in 5 seconds)\n**mentions:** 5\n**words:** none\n\nStaff are exempt." }),
        ping: () => good("Pong! 38 ms"),
        help: () => reply({ title: "Piroma commands", description: "Use `/help <command>` for details.", fields: Object.entries(Object.groupBy?.(COMMANDS, (c) => c.category) ?? {}).map(([name, items]) => ({ name, value: items.map((c) => `\`${c.name}\``).join(" ") })) })
    };

    const mark = (c) => (c?.slash === false ? "!" : "/");
    const run = (line) => {
        const text = line.trim();
        if (!text) return;
        say("you", h("div", {}, text));
        if (!/^[/!]/.test(text)) return;
        const [name, ...args] = text.slice(1).split(/\s+/);
        const command = COMMANDS.find((c) => c.name === name.toLowerCase() || c.aliases.includes(name.toLowerCase()));
        if (!command) bad(`Piroma doesn't have that command. Try \`/help\`.`);
        else if (ACTIONS[command.name]) ACTIONS[command.name](args);
        else reply({ title: `${mark(command)}${command.name}`, description: `${command.desc}\n\n\`${mark(command)}${command.name}${command.usage ? ` ${command.usage}` : ""}\``, fields: [{ name: "In this demo", value: "This one isn't acted out here, but it works in a real server." }] });
    };

    const pick = (name) => { input.value = `${mark(COMMANDS.find((c) => c.name === name))}${name} `; menu.hidden = true; input.focus(); };
    const suggest = () => {
        const typed = /^[/!](\S*)$/.exec(input.value)?.[1]?.toLowerCase();
        const found = typed === undefined ? [] : COMMANDS.filter((c) => c.name.startsWith(typed)).slice(0, 40);
        menu.hidden = !found.length;
        choice = 0;
        menu.replaceChildren(...found.map((c, i) => h("button", { type: "button", tabindex: "-1", "aria-selected": String(i === 0), onclick: () => pick(c.name) }, h("b", {}, `${mark(c)}${c.name}`), h("span", {}, c.desc))));
    };
    input.addEventListener("input", suggest);
    input.addEventListener("blur", () => setTimeout(() => { menu.hidden = true; }, 150));
    input.addEventListener("keydown", (event) => {
        if (menu.hidden) return;
        const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (move) {
            event.preventDefault();
            choice = (choice + move + menu.children.length) % menu.children.length;
            [...menu.children].forEach((b, i) => { b.setAttribute("aria-selected", String(i === choice)); if (i === choice) b.scrollIntoView({ block: "nearest" }); });
        } else if (event.key === "Tab") {
            event.preventDefault();
            pick(menu.children[choice].querySelector("b").textContent.slice(1));
        } else if (event.key === "Escape") menu.hidden = true;
    });
    root.querySelector("form").addEventListener("submit", (event) => {
        event.preventDefault();
        const line = input.value;
        input.value = "";
        menu.hidden = true;
        run(line);
    });
    say("noah", h("div", {}, "join my server!! discord.gg/free-stuff"));
    reply({ description: "@noah, your message was removed: server invite." });
    return run;
}

for (const root of document.querySelectorAll("[data-demo]")) {
    const run = startDemo(root);
    document.querySelectorAll("[data-try]").forEach((chip) => chip.addEventListener("click", () => run(chip.dataset.try)));
}
