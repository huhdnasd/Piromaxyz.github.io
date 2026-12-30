import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { signValue } from "../lib/security.js";

const PORT = "18787";
const ORIGIN = `http://localhost:${PORT}`;
const OWNER = "100000000000000002";
const OTHER = "100000000000000009";
const SECRET = "s".repeat(40);
const KEY = "k".repeat(32);
let server;
let bot;
const seen = [];

const cookieFor = (userId) => `piroma_bot_session=${signValue({ userId, username: "x", csrf: "token", exp: Math.floor(Date.now() / 1000) + 60 }, SECRET)}`;
const ask = (userId, body, headers = {}) => fetch(`${ORIGIN}/api/bot`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: ORIGIN, "X-CSRF-Token": "token", Cookie: cookieFor(userId), ...headers },
    body: JSON.stringify(body)
});

before(async () => {
    server = spawn(process.execPath, ["server.js"], {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        env: { PATH: process.env.PATH, DASHBOARD_LOCAL: "1", DASHBOARD_LOCAL_KEY: KEY, PORT, PUBLIC_ORIGIN: ORIGIN, API_PUBLIC_URL: ORIGIN, OWNER_DISCORD_ID: OWNER, SESSION_SECRET: SECRET, BOT_CONNECTION_SECRET: "b".repeat(40) }
    });
    server.stderr.pipe(process.stderr);
    await new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("exit", () => reject(new Error("The server stopped early.")));
    });
    // The same client the bot uses: Node's own WebSocket.
    bot = new WebSocket(`ws://localhost:${PORT}/bot/connect`);
    bot.addEventListener("open", () => bot.send(JSON.stringify({ type: "authenticate", token: "b".repeat(40) })));
    await new Promise((resolve) => {
        bot.addEventListener("message", ({ data }) => {
            const message = JSON.parse(data);
            if (message.type === "authenticated") {
                bot.send(JSON.stringify({ type: "heartbeat", clientId: "100000000000000001", startedAt: new Date().toISOString(), guilds: [] }));
            } else if (message.type === "heartbeat_ack") resolve();
            else if (message.type === "request") {
                seen.push(message);
                const refused = message.method === "cases";
                bot.send(JSON.stringify({ type: "response", id: message.id, ok: !refused, ...(refused ? { error: "No access." } : { result: { ok: true } }) }));
            }
        });
    });
});
after(() => {
    bot?.close();
    server?.kill();
});

test("anyone signed in reaches the bot as themselves", async () => {
    const response = await ask(OTHER, { method: "run", params: { guildId: "1", command: "ping", userId: OWNER } });
    assert.equal(response.status, 200);
    assert.equal(seen.at(-1).userId, OTHER);
});

test("signed-out, forged and cross-site requests are refused", async () => {
    const body = { method: "servers" };
    assert.equal((await ask(OTHER, body, { Cookie: "" })).status, 401);
    assert.equal((await ask(OTHER, body, { Cookie: `${cookieFor(OTHER)}x` })).status, 401);
    assert.equal((await ask(OTHER, body, { "X-CSRF-Token": "wrong" })).status, 403);
    assert.equal((await ask(OTHER, body, { Origin: "https://evil.example" })).status, 403);
});

test("the bot's refusal is passed on", async () => {
    const response = await ask(OTHER, { method: "cases" });
    assert.equal(response.status, 422);
    assert.equal((await response.json()).error, "No access.");
});

test("logs from every server are only for the owner", async () => {
    const logs = (userId) => fetch(`${ORIGIN}/api/owner/logs`, { headers: { Cookie: cookieFor(userId) } });
    assert.equal((await logs(OTHER)).status, 403);
    assert.equal((await logs(OWNER)).status, 200);
});

test("local mode needs its private link and hides the backend's files", async () => {
    assert.equal((await fetch(`${ORIGIN}/auth/local?key=wrong`, { redirect: "manual" })).status, 403);
    assert.equal((await fetch(`${ORIGIN}/auth/local?key=${KEY}`, { redirect: "manual" })).status, 303);
    assert.equal((await fetch(`${ORIGIN}/index.html`)).status, 200);
    for (const path of ["/backend/server.js", "/BACKEND/server.js", "/%62ackend/server.js", "/.git/config", "/backend/.env", "/js/..%2fbackend/server.js", "/css/%2e%2e/backend/server.js"]) {
        assert.equal((await fetch(ORIGIN + path)).status, 404, path);
    }
});

test("public status shares the bot's app ID but no server details", async () => {
    const status = await (await fetch(`${ORIGIN}/api/public/status`)).json();
    assert.equal(status.status, "online");
    assert.equal(status.clientId, "100000000000000001");
    assert.deepEqual(status.approvedServers, []);
});
