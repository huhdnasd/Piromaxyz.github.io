import "dotenv/config";

import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { URL, fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { WebSocket, WebSocketServer } from "ws";
import {
    parseCookies,
    redactText,
    safeEqual,
    signValue,
    validateJsonObject,
    verifyValue
} from "./lib/security.js";
import { validateHeartbeat, validateRequest, validateResponse } from "./lib/protocol.js";
import { memoryStore, supabaseStore } from "./lib/store.js";

function required(name) {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`Missing required environment variable: ${name}`);
    return value;
}

function readOrigin(name, fallback) {
    const configuredValue = process.env[name]?.trim();
    if (isProduction && !configuredValue) throw new Error(`Missing required environment variable: ${name}`);
    const value = configuredValue || fallback;
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.pathname !== "/" || url.search || url.hash) {
        throw new Error(`${name} must be an HTTP(S) origin with no path, query, or fragment.`);
    }
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
        throw new Error(`${name} must use HTTPS in production.`);
    }
    return url.origin;
}

const isProduction = process.env.NODE_ENV === "production";
// Local mode is started by local.js. It only listens on this computer, signs in with a
// private link instead of Discord, serves the website itself and keeps records in memory.
const isLocal = process.env.DASHBOARD_LOCAL === "1";
if (isLocal && isProduction) throw new Error("Local mode can't run in production.");
const config = {
    port: Number.parseInt(process.env.PORT ?? "3000", 10),
    publicOrigin: readOrigin("PUBLIC_ORIGIN", "http://localhost:8000"),
    apiPublicUrl: readOrigin("API_PUBLIC_URL", "http://localhost:3000"),
    discordClientId: isLocal ? "" : required("DISCORD_CLIENT_ID"),
    discordClientSecret: isLocal ? "" : required("DISCORD_CLIENT_SECRET"),
    ownerDiscordId: required("OWNER_DISCORD_ID"),
    sessionSecret: required("SESSION_SECRET"),
    botConnectionSecret: required("BOT_CONNECTION_SECRET"),
    supabaseUrl: isLocal ? "" : required("SUPABASE_URL"),
    supabaseServiceRoleKey: isLocal ? "" : required("SUPABASE_SERVICE_ROLE_KEY"),
    localKey: isLocal ? required("DASHBOARD_LOCAL_KEY") : "",
    approvedGuildIds: new Set((process.env.APPROVED_GUILD_IDS ?? "")
        .split(",").map((id) => id.trim()).filter(Boolean)),
    botLogRetentionDays: Number.parseInt(process.env.BOT_LOG_RETENTION_DAYS ?? "30", 10),
    botCommandRetentionDays: Number.parseInt(process.env.BOT_COMMAND_RETENTION_DAYS ?? "90", 10),
    secureCookies: isProduction,
    sessionCookie: "piroma_bot_session",
    stateCookie: "piroma_oauth_state",
    heartbeatMaxAgeMs: 45000,
    websocketPath: "/bot/connect"
};

if (!/^\d{17,20}$/.test(config.ownerDiscordId)) throw new Error("OWNER_DISCORD_ID must be a Discord user ID.");
if (!isLocal && !/^\d{17,20}$/.test(config.discordClientId)) throw new Error("DISCORD_CLIENT_ID must be a Discord application ID.");
if (config.sessionSecret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
if (config.botConnectionSecret.length < 32) throw new Error("BOT_CONNECTION_SECRET must contain at least 32 characters.");
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error("PORT must be a valid TCP port.");
for (const [name, days] of [
    ["BOT_LOG_RETENTION_DAYS", config.botLogRetentionDays],
    ["BOT_COMMAND_RETENTION_DAYS", config.botCommandRetentionDays]
]) {
    if (!Number.isInteger(days) || days < 1 || days > 3650) throw new Error(`${name} must be between 1 and 3650 days.`);
}
if (!isLocal && !/^https?:\/\//.test(config.supabaseUrl)) throw new Error("SUPABASE_URL must be an HTTP(S) URL.");
for (const guildId of config.approvedGuildIds) {
    if (!/^\d{17,20}$/.test(guildId)) throw new Error("APPROVED_GUILD_IDS must contain only Discord server IDs.");
}
if (config.approvedGuildIds.size > 500) throw new Error("APPROVED_GUILD_IDS may contain at most 500 server IDs.");
const store = isLocal ? memoryStore() : supabaseStore(createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
}));
const app = express();
const server = createServer(app);
const websocketServer = new WebSocketServer({
    noServer: true,
    maxPayload: 1024 * 1024,
    perMessageDeflate: false
});
const pendingRequests = new Map();
let activeBot = null;
let lastHeartbeatAt = 0;
let currentBotStartedAt = null;
let botClientId = null;

app.disable("x-powered-by");
app.set("trust proxy", isProduction ? 1 : false);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
if (isLocal) {
    // Another site could point its own domain at this computer, so only accept the real address.
    app.use((request, response, next) => (request.headers.host === new URL(config.publicOrigin).host
        ? next() : response.status(403).send("Open the dashboard at its localhost address.")));
}
app.use((request, response, next) => {
    const origin = request.get("origin");
    if (origin === config.publicOrigin) {
        response.setHeader("Access-Control-Allow-Origin", config.publicOrigin);
        response.setHeader("Access-Control-Allow-Credentials", "true");
        response.setHeader("Vary", "Origin");
    }
    if (request.method === "OPTIONS") {
        if (origin !== config.publicOrigin) return response.sendStatus(403);
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token");
        return response.sendStatus(204);
    }
    next();
});
app.use(express.json({ limit: "16kb", strict: true }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false
});
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 240,
    standardHeaders: "draft-8",
    legacyHeaders: false
});
app.use("/auth", authLimiter);
app.use("/callback", rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api", apiLimiter);

function cookieAttributes({ maxAge, path = "/", httpOnly = true } = {}) {
    return [
        `Path=${path}`,
        "SameSite=Lax",
        ...(httpOnly ? ["HttpOnly"] : []),
        ...(config.secureCookies ? ["Secure"] : []),
        ...(maxAge === undefined ? [] : [`Max-Age=${maxAge}`])
    ].join("; ");
}

function setCookie(response, name, value, options = {}) {
    response.append("Set-Cookie", `${name}=${value}; ${cookieAttributes(options)}`);
}

function clearCookie(response, name, path = "/") {
    setCookie(response, name, "", { path, maxAge: 0 });
}

function getSession(request) {
    const cookie = parseCookies(request.headers.cookie).get(config.sessionCookie);
    const session = verifyValue(cookie, config.sessionSecret);
    if (!session || !/^\d{17,20}$/.test(session.userId ?? "") || typeof session.csrf !== "string") return null;
    return session;
}

const isOwner = (session) => safeEqual(session.userId, config.ownerDiscordId);

/** Anyone signed in with Discord. The bot decides which servers and actions they get. */
function requireUser(request, response, next) {
    const session = getSession(request);
    if (!session) return response.status(401).json({ error: "Sign in with Discord first. (PIR-805)" });
    request.userSession = session;
    next();
}

/** Only whoever runs Piroma, for anything that covers more than one server. */
function requireOwner(request, response, next) {
    requireUser(request, response, () => (isOwner(request.userSession)
        ? next() : response.status(403).json({ error: "Only Piroma's owner can see that. (PIR-807)" })));
}

function requireCsrf(request, response, next) {
    const origin = request.get("origin");
    const csrf = request.get("x-csrf-token");
    if (origin !== config.publicOrigin || !safeEqual(csrf, request.userSession.csrf)) {
        return response.status(403).json({ error: "Request verification failed. Refresh the page. (PIR-806)" });
    }
    next();
}

function asyncRoute(handler) {
    return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}

function publicStatusPayload(status, guildRows) {
    const now = Date.now();
    const lastHeartbeat = status?.last_heartbeat ? Date.parse(status.last_heartbeat) : 0;
    const online = Boolean(status?.online) && Number.isFinite(lastHeartbeat) &&
        now - lastHeartbeat <= config.heartbeatMaxAgeMs;
    const guilds = guildRows.map((guild) => ({
        name: guild.guild_name,
        memberCount: guild.member_count
    }));
    return {
        status: online ? "online" : "offline",
        uptimeSeconds: online && status?.started_at
            ? Math.max(0, Math.floor((now - Date.parse(status.started_at)) / 1000))
            : null,
        lastSeen: lastHeartbeat ? new Date(lastHeartbeat).toISOString() : null,
        approvedServers: guilds,
        approvedServerCount: guilds.length,
        approvedMemberCount: guilds.reduce((total, guild) => total + guild.memberCount, 0)
    };
}

const addLog = (level, message) => store.addLog(level, redactText(message));
const logFailure = (operation) => (error) => console.error(`Could not ${operation}:`, error.message, error.cause?.message ?? "");

const botIsOnline = () => activeBot?.readyState === WebSocket.OPEN && Date.now() - lastHeartbeatAt <= config.heartbeatMaxAgeMs;

function rejectPending(reason) {
    for (const [id, pending] of pendingRequests) {
        clearTimeout(pending.timeout);
        pendingRequests.delete(id);
        pending.reject(Object.assign(new Error(reason), { status: 503, expose: true }));
    }
}

/** Sends one question to the bot and waits for its answer. */
function askBot(method, params, userId) {
    const mine = [...pendingRequests.values()].filter((pending) => pending.userId === userId).length;
    if (mine >= 10) throw Object.assign(new Error("Too many requests at once. Wait a moment and try again. (PIR-804)"), { status: 429, expose: true });
    if (!botIsOnline()) throw Object.assign(new Error("The bot isn't connected right now. (PIR-802)"), { status: 503, expose: true });
    const id = randomUUID();
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            pendingRequests.delete(id);
            reject(Object.assign(new Error("The bot took too long to answer. (PIR-803)"), { status: 504, expose: true }));
        }, 30000);
        pendingRequests.set(id, { resolve, reject, timeout, userId });
        activeBot.send(JSON.stringify({ type: "request", id, method, params, userId }));
    });
}

app.get("/healthz", (_request, response) => response.json({ status: "ok" }));
// People who open this address by itself want the website. Local mode serves the website here.
if (!isLocal) app.get("/", (_request, response) => response.redirect(302, config.publicOrigin));

function startSession(response, user) {
    const session = {
        userId: user.id,
        username: typeof user.username === "string" ? user.username.slice(0, 100) : "Owner",
        csrf: randomBytes(32).toString("base64url"),
        exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60
    };
    setCookie(response, config.sessionCookie, signValue(session, config.sessionSecret), { path: "/", maxAge: 8 * 60 * 60 });
    response.redirect(303, `${config.publicOrigin}/dashboard.html`);
}

if (isLocal) {
    app.get("/auth/local", (request, response) => {
        if (!safeEqual(request.query.key, config.localKey)) return response.status(403).send("Use the full link shown in the terminal.");
        startSession(response, { id: config.ownerDiscordId, username: "Owner" });
    });
}

app.get("/auth/discord", (request, response) => {
    if (isLocal) return response.status(404).send("Open the private link shown in the terminal to sign in.");
    const state = randomBytes(32).toString("base64url");
    const signedState = signValue({ state, exp: Math.floor(Date.now() / 1000) + 600 }, config.sessionSecret);
    setCookie(response, config.stateCookie, signedState, { path: "/auth/discord/callback", maxAge: 600 });
    const authorize = new URL("https://discord.com/oauth2/authorize");
    authorize.searchParams.set("client_id", config.discordClientId);
    authorize.searchParams.set("redirect_uri", `${config.apiPublicUrl}/auth/discord/callback`);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("scope", "identify");
    authorize.searchParams.set("state", state);
    response.redirect(302, authorize.toString());
});

app.get("/auth/discord/callback", asyncRoute(async (request, response) => {
    const cookies = parseCookies(request.headers.cookie);
    const signedState = verifyValue(cookies.get(config.stateCookie), config.sessionSecret);
    clearCookie(response, config.stateCookie, "/auth/discord/callback");
    const state = typeof request.query.state === "string" ? request.query.state : "";
    if (!signedState?.state || !safeEqual(signedState.state, state)) {
        return response.status(400).send("Discord sign-in could not be verified. Return to the bot dashboard and try again. (PIR-810)");
    }
    if (typeof request.query.error === "string" || typeof request.query.code !== "string") {
        return response.redirect(303, `${config.publicOrigin}/dashboard.html?login=cancelled`);
    }

    // Discord often blocks shared hosting addresses, so the bot makes these requests from its own.
    let user;
    try {
        user = await askBot("signIn", {
            code: request.query.code,
            redirectUri: `${config.apiPublicUrl}/auth/discord/callback`,
            clientSecret: config.discordClientSecret
        }, null);
    } catch (error) {
        console.error("Discord sign-in failed:", error.message);
        return response.redirect(303, `${config.publicOrigin}/dashboard.html?login=${error.status === 503 ? "offline" : "failed"}`);
    }
    if (!/^\d{17,20}$/.test(user.id ?? "")) {
        return response.redirect(303, `${config.publicOrigin}/dashboard.html?login=failed`);
    }

    startSession(response, user);
}));

/**
 * The page people land on after signing in with Roblox. The bot keeps the sign-in details and
 * writes the page. This only passes it on, so visitors see Piroma's own address.
 */
const verifyPage = asyncRoute(async (request, response) => {
    let page;
    try {
        page = await askBot("verifyPage", { method: request.method, path: request.originalUrl, body: typeof request.body === "string" ? request.body : "" }, "verify");
    } catch (error) {
        console.error("Verification page failed:", error.message);
        page = { status: error.status === 429 ? 429 : 503, html: "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Piroma is offline</title><style>:root{color-scheme:light dark}body{font:17px/1.5 system-ui,sans-serif;max-width:26rem;margin:15vh auto;padding:0 1.25rem}</style><h1>Piroma isn't answering</h1><p>Nothing was linked. Wait a few minutes, then press Verify in Discord again.</p><p>Error PIR-802</p></html>" };
    }
    if (typeof page.html !== "string" || !Number.isInteger(page.status) || page.status < 200 || page.status > 599) throw new Error("The bot sent an unusable page.");
    // Only ever send people back to Discord.
    if (page.location?.startsWith("https://discord.com/")) response.setHeader("Location", page.location);
    response.status(page.status).set({
        "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://discord.com; frame-ancestors 'none'; base-uri 'none'"
    }).send(page.html);
});
app.get("/callback", verifyPage);
app.post("/callback/confirm", express.text({ type: "application/x-www-form-urlencoded", limit: "2kb" }), verifyPage);

app.get("/auth/logout", (_request, response) => response.status(405).json({ error: "Use POST to sign out." }));
app.post("/auth/logout", requireUser, requireCsrf, (_request, response) => {
    clearCookie(response, config.sessionCookie);
    response.status(204).end();
});

app.get("/api/public/status", asyncRoute(async (_request, response) => {
    const status = await store.getStatus();
    const guildRows = config.approvedGuildIds.size ? await store.getGuilds([...config.approvedGuildIds]) : [];
    const connected = botIsOnline();
    response.setHeader("Cache-Control", "no-store");
    response.json({
        ...publicStatusPayload({
            ...status,
            online: connected,
            started_at: connected ? currentBotStartedAt : status?.started_at,
            last_heartbeat: connected ? new Date(lastHeartbeatAt).toISOString() : status?.last_heartbeat
        }, guildRows ?? []),
        clientId: botClientId
    });
}));

app.get("/api/session", (request, response) => {
    const session = getSession(request);
    response.setHeader("Cache-Control", "no-store");
    if (!session) return response.json({ authenticated: false, local: isLocal });
    response.json({
        authenticated: true,
        local: isLocal,
        botConnected: botIsOnline(),
        owner: isOwner(session),
        user: { id: session.userId, username: session.username },
        csrfToken: session.csrf,
        expiresAt: session.exp * 1000
    });
});

app.get("/api/owner/logs", requireOwner, asyncRoute(async (request, response) => {
    const parsedLimit = Number.parseInt(String(request.query.limit ?? "100"), 10);
    const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 200) : 100;
    const logs = await store.getLogs(limit);
    response.setHeader("Cache-Control", "no-store");
    response.json({ logs });
}));

app.post("/api/bot", requireUser, requireCsrf, asyncRoute(async (request, response) => {
    const { error, value } = validateRequest(request.body);
    if (error) return response.status(400).json({ error });
    const { userId } = request.userSession;
    response.setHeader("Cache-Control", "no-store");
    if (!value.changes) return response.json(await askBot(value.method, value.params, userId));

    const id = randomUUID();
    const name = value.method === "run" ? value.params.command : value.method.toLowerCase();
    await store.startCommand({ id, command: name, arguments: value.params, requested_by: userId });
    try {
        const result = await askBot(value.method, value.params, userId);
        const worked = result.ok !== false;
        await store.finishCommand(id, worked ? "completed" : "failed", { ok: worked });
        await addLog(worked ? "info" : "warn", `${name} ${worked ? "ran" : "was refused"} from the dashboard in server ${value.params.guildId}.`);
        response.json(result);
    } catch (failure) {
        await store.finishCommand(id, "failed", { error: failure.message }).catch(logFailure("save a failed command"));
        throw failure;
    }
}));

if (isLocal) {
    const site = fileURLToPath(new URL("..", import.meta.url));
    // Only the website's public files. Encoded paths don't match, so they can't reach the backend.
    const isPublic = /^\/(?:[\w-]+\.(?:html|txt|xml)|(?:css|js|assets)\/[\w./-]+)?$/;
    app.use((request, response, next) => (isPublic.test(request.path) ? next() : response.sendStatus(404)));
    app.use(express.static(site, { dotfiles: "ignore", setHeaders: (response) => response.setHeader("Cache-Control", "no-cache") }));
}

app.use((error, request, response, _next) => {
    if (!error?.expose) console.error("API request failed:", error?.stack ?? error, error?.cause ?? "");
    if (response.headersSent) return;
    const status = Number.isInteger(error?.status) ? error.status : 500;
    response.status(status).json({
        error: status >= 500 && !error.expose ? "The request could not be completed. (PIR-812)" : error.message
    });
});

server.on("upgrade", (request, socket, head) => {
    let url;
    try {
        url = new URL(request.url, config.apiPublicUrl);
    } catch {
        socket.destroy();
        return;
    }
    if (url.pathname !== config.websocketPath || url.search || request.headers.origin) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
    }
    websocketServer.handleUpgrade(request, socket, head, (websocket) => {
        websocketServer.emit("connection", websocket, request);
    });
});

websocketServer.on("connection", (websocket) => {
    let authenticated = false;
    const authTimeout = setTimeout(() => websocket.close(4003, "Authentication required"), 5000);

    websocket.on("message", (data) => {
        let message;
        try {
            message = JSON.parse(data.toString("utf8"));
        } catch {
            websocket.close(4002, "Invalid JSON");
            return;
        }
        if (!message || typeof message !== "object" || Array.isArray(message)) {
            websocket.close(4002, "Invalid message");
            return;
        }

        if (!authenticated) {
            if (message.type !== "authenticate" || !safeEqual(message.token, config.botConnectionSecret)) {
                websocket.close(4003, "Authentication failed");
                return;
            }
            authenticated = true;
            clearTimeout(authTimeout);
            const previousBot = activeBot;
            activeBot = websocket;
            lastHeartbeatAt = 0;
            currentBotStartedAt = null;
            if (previousBot && previousBot !== websocket) previousBot.close(4001, "Replaced by a new bot connection");
            void addLog("info", "Authenticated bot connection established.")
                .catch(logFailure("record the bot connection"));
            websocket.send(JSON.stringify({ type: "authenticated" }));
            return;
        }

        if (activeBot !== websocket) return;

        if (message.type === "heartbeat") {
            const validation = validateHeartbeat(message);
            if (validation.error) {
                websocket.close(4002, validation.error);
                return;
            }
            const startedAt = validation.value.startedAt;
            const heartbeatAt = Date.now();
            currentBotStartedAt = startedAt;
            botClientId = validation.value.clientId;
            lastHeartbeatAt = heartbeatAt;
            const approvedGuilds = validation.value.guilds
                .filter((guild) => config.approvedGuildIds.has(guild.guild_id));
            const at = new Date(heartbeatAt).toISOString();
            void (async () => {
                await store.setOnline(startedAt, at);
                if (config.approvedGuildIds.size) await store.setGuilds(approvedGuilds, [...config.approvedGuildIds], at);
            })().catch(logFailure("save the bot heartbeat"));
            websocket.send(JSON.stringify({ type: "heartbeat_ack" }));
            return;
        }

        if (message.type === "log") {
            if (!["debug", "info", "warn", "error"].includes(message.level) || typeof message.message !== "string") {
                websocket.close(4002, "Invalid log message");
                return;
            }
            void addLog(message.level, message.message)
                .catch(logFailure("save a bot log"));
            return;
        }

        if (message.type === "response") {
            const validation = validateResponse(message);
            if (validation.error) {
                websocket.close(4002, validation.error);
                return;
            }
            const { id, ok, result, error } = validation.value;
            const pending = pendingRequests.get(id);
            if (!pending) return;
            clearTimeout(pending.timeout);
            pendingRequests.delete(id);
            if (ok) pending.resolve(result);
            else pending.reject(Object.assign(new Error(error), { status: 422, expose: true }));
            return;
        }

        websocket.close(4002, "Unsupported message type");
    });

    websocket.on("close", () => {
        clearTimeout(authTimeout);
        if (activeBot !== websocket) return;
        activeBot = null;
        currentBotStartedAt = null;
        const lastSeen = new Date(lastHeartbeatAt || Date.now()).toISOString();
        void store.setOffline(lastSeen).catch(logFailure("mark the bot offline"));
        void addLog("warn", "Bot connection closed.").catch(logFailure("record the bot disconnect"));
        rejectPending("The bot disconnected before it could answer. (PIR-802)");
    });

    websocket.on("error", (error) => console.error("Bot WebSocket error:", error.message));
});

server.listen(config.port, ...(isLocal ? ["127.0.0.1"] : []), () => {
    if (isLocal) console.log(`\nOpen your dashboard:\n  ${config.publicOrigin}/auth/local?key=${config.localKey}\n\nThat link signs you in, so don't share it. Press Ctrl+C to stop.\n`);
    else console.log(`Piroma bot dashboard API listening on port ${config.port}`);
}).on("error", (error) => {
    console.error("Could not start Piroma bot dashboard API:", error.message);
    process.exitCode = 1;
});

const retentionTimer = setInterval(() => {
    const now = Date.now();
    const logCutoff = new Date(now - config.botLogRetentionDays * 86400000).toISOString();
    const commandCutoff = new Date(now - config.botCommandRetentionDays * 86400000).toISOString();
    void store.prune(logCutoff, commandCutoff).catch(logFailure("prune old records"));
}, 60 * 60 * 1000);
retentionTimer.unref();

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
        clearInterval(retentionTimer);
        websocketServer.clients.forEach((client) => client.close(1001, "Server shutting down"));
        server.close((error) => {
            if (error) {
                console.error("Could not close API server cleanly:", error.message);
                process.exitCode = 1;
            }
            process.exit();
        });
    });
}
