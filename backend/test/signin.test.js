import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const API = "http://localhost:18788";
const SITE = "http://localhost:18790";
const USER = "100000000000000009";
let database;
let server;
let bot;
let reply = { ok: true, result: { id: USER, username: "noah" } };
const seen = [];

const get = (path, cookie = "") => fetch(API + path, { redirect: "manual", headers: { Cookie: cookie } });
const cookieOf = (response, name) => response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(";")[0] ?? "";
async function signIn(query = "code=one-time") {
    const started = await get("/auth/discord");
    const state = new URL(started.headers.get("location")).searchParams.get("state");
    return get(`/auth/discord/callback?${query}&state=${state}`, cookieOf(started, "piroma_oauth_state"));
}
function connectBot() {
    bot = new WebSocket(`${API.replace("http", "ws")}/bot/connect`);
    bot.addEventListener("open", () => bot.send(JSON.stringify({ type: "authenticate", token: "b".repeat(40) })));
    return new Promise((resolve) => bot.addEventListener("message", ({ data }) => {
        const message = JSON.parse(data);
        if (message.type === "authenticated") bot.send(JSON.stringify({ type: "heartbeat", startedAt: new Date().toISOString(), guilds: [] }));
        else if (message.type === "heartbeat_ack") resolve();
        else if (message.type === "request") {
            seen.push(message);
            bot.send(JSON.stringify({ type: "response", id: message.id, ...reply }));
        }
    }));
}

before(async () => {
    database = createServer((request, response) => response.setHeader("Content-Type", "application/json").end("[]"));
    await new Promise((resolve) => database.listen(18789, resolve));
    server = spawn(process.execPath, ["server.js"], {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        env: {
            PATH: process.env.PATH, PORT: "18788", PUBLIC_ORIGIN: SITE, API_PUBLIC_URL: API, DISCORD_CLIENT_ID: "100000000000000001", DISCORD_CLIENT_SECRET: "app-secret",
            OWNER_DISCORD_ID: "100000000000000002", SESSION_SECRET: "s".repeat(40), BOT_CONNECTION_SECRET: "b".repeat(40), SUPABASE_URL: "http://localhost:18789", SUPABASE_SERVICE_ROLE_KEY: "key"
        }
    });
    await new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("exit", () => reject(new Error("The server stopped early.")));
    });
});
after(() => {
    bot?.close();
    server?.kill();
    database?.close();
});

test("sign-in explains when the bot isn't connected", async () => {
    assert.equal((await signIn()).headers.get("location"), `${SITE}/dashboard.html?login=offline`);
});

test("the bot finishes the sign-in and the session is that person's", async () => {
    await connectBot();
    const response = await signIn();
    assert.equal(response.headers.get("location"), `${SITE}/dashboard.html`);
    assert.equal(seen.at(-1).method, "signIn");
    assert.deepEqual(seen.at(-1).params, { code: "one-time", redirectUri: `${API}/auth/discord/callback`, clientSecret: "app-secret" });

    const cookie = cookieOf(response, "piroma_bot_session");
    const session = await (await get("/api/session", cookie)).json();
    assert.deepEqual(session.user, { id: USER, username: "noah" });
    assert.equal(session.owner, false);

    // Visitors can't send the sign-in request themselves.
    const count = seen.length;
    const direct = await fetch(`${API}/api/bot`, {
        method: "POST", headers: { "Content-Type": "application/json", Origin: SITE, "X-CSRF-Token": session.csrfToken, Cookie: cookie }, body: JSON.stringify({ method: "signIn", params: {} })
    });
    assert.equal(direct.status, 400);
    assert.equal(seen.length, count);
});

test("refused, cancelled and forged sign-ins don't start a session", async () => {
    reply = { ok: false, error: "Discord refused the sign-in (401 invalid_client)." };
    const refused = await signIn();
    assert.equal(refused.headers.get("location"), `${SITE}/dashboard.html?login=failed`);
    assert.equal(cookieOf(refused, "piroma_bot_session"), "");
    assert.equal((await signIn("error=access_denied")).headers.get("location"), `${SITE}/dashboard.html?login=cancelled`);
    const count = seen.length;
    assert.equal((await get("/auth/discord/callback?code=x&state=forged")).status, 400);
    assert.equal(seen.length, count);
});

test("the Roblox linking page is passed between the visitor and the bot", async () => {
    reply = { ok: true, result: { status: 200, html: "<p>Link these accounts?</p>", location: null } };
    const page = await get("/callback?code=abc&state=xyz");
    assert.equal(page.status, 200);
    assert.equal(await page.text(), "<p>Link these accounts?</p>");
    assert.match(page.headers.get("content-security-policy"), /default-src 'none'/);
    assert.equal(page.headers.get("cache-control"), "no-store");
    assert.equal(seen.at(-1).method, "verifyPage");
    assert.deepEqual(seen.at(-1).params, { method: "GET", path: "/callback?code=abc&state=xyz", body: "" });

    const confirm = () => fetch(`${API}/callback/confirm`, { method: "POST", redirect: "manual", headers: { Origin: "null" }, body: new URLSearchParams({ token: "t-1" }) });
    reply = { ok: true, result: { status: 303, html: "", location: "https://discord.com/channels/1/2" } };
    const done = await confirm();
    assert.deepEqual([done.status, done.headers.get("location")], [303, "https://discord.com/channels/1/2"]);
    assert.equal(seen.at(-1).params.body, "token=t-1");
    reply.result.location = "https://discord.com.evil.example/";
    assert.equal((await confirm()).headers.get("location"), null);

    reply = { ok: false, error: "No." };
    const failed = await get("/callback?code=abc&state=xyz");
    assert.equal(failed.status, 503);
    assert.match(await failed.text(), /PIR-802/);
});

test("opening the address by itself leads to the website", async () => {
    const home = await get("/");
    assert.equal(home.status, 302);
    assert.equal(new URL(home.headers.get("location")).origin, SITE);
});
