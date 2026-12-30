import { BOT_API_BASE_URL } from "./bot-dashboard-config.js";
import { ago } from "./discord-view.js";
import { h, setInvite } from "./site.js";

const root = document.querySelector("#live-status");
const get = (name) => root.querySelector(`[data-live="${name}"]`);

function uptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

async function update() {
    try {
        const response = await fetch(`${BOT_API_BASE_URL}/api/public/status`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const online = data.status === "online";
        get("pulse").className = `pulse ${online ? "online" : "offline"}`;
        get("title").textContent = online ? "Piroma is online" : "Piroma is offline";
        get("detail").textContent = online ? `Up for ${uptime(data.uptimeSeconds ?? 0)}.` : data.lastSeen ? `Last seen ${ago(Date.parse(data.lastSeen))}.` : "The bot hasn't connected yet.";
        get("servers").replaceChildren(...data.approvedServers.map((s) => h("li", {}, h("span", {}, s.name), h("strong", {}, `${Number(s.memberCount).toLocaleString()} members`))));
        get("server-box").hidden = !data.approvedServers.length;
        if (data.clientId) setInvite(data.clientId);
    } catch {
        get("pulse").className = "pulse";
        get("title").textContent = "Live status isn't available";
        get("detail").textContent = "This page couldn't reach the status service, so it can't tell whether the bot is online. The notes below are posted by the team.";
        get("server-box").hidden = true;
    }
}
update();
setInterval(() => { if (!document.hidden) update(); }, 15000);
