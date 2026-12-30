/**
 * Runs the dashboard on this computer, next to the bot. Nothing is reachable from outside.
 *   npm run local -- /path/to/piroma-bot
 * The first run adds DASHBOARD_URL and DASHBOARD_SECRET to the bot's .env. Restart the bot after that.
 */
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";

const stop = (message) => {
    console.error(message);
    process.exit(1);
};

const folder = process.argv[2] && resolve(process.argv[2]);
const envFile = folder && join(folder, ".env");
if (!envFile || !existsSync(envFile)) stop("Give the bot's folder, the one with its .env file. For example:\n  npm run local -- ~/Downloads/piroma-bot");

const port = process.env.DASHBOARD_PORT ?? "8787";
const origin = `http://localhost:${port}`;
const bot = parseEnv(readFileSync(envFile, "utf8"));
const owner = (bot.OWNER_IDS ?? "").split(",")[0].trim();
if (!/^\d{17,20}$/.test(owner)) stop("Set OWNER_IDS in the bot's .env to your Discord user ID, then run this again.");

let secret = bot.DASHBOARD_SECRET?.trim();
if (!secret) {
    if (bot.DASHBOARD_SECRET !== undefined || bot.DASHBOARD_URL !== undefined) {
        stop("The bot's .env has DASHBOARD_URL or DASHBOARD_SECRET without a secret. Remove those lines, then run this again.");
    }
    secret = randomBytes(48).toString("base64url");
    appendFileSync(envFile, `\n# Added by the website's "npm run local"\nDASHBOARD_URL=${origin}\nDASHBOARD_SECRET=${secret}\n`);
    console.log("Added DASHBOARD_URL and DASHBOARD_SECRET to the bot's .env. Restart the bot so it connects.");
} else if (bot.DASHBOARD_URL?.trim() !== origin) {
    console.warn(`The bot's DASHBOARD_URL isn't ${origin}, so it will connect somewhere else.`);
}

Object.assign(process.env, {
    NODE_ENV: "development",
    DASHBOARD_LOCAL: "1",
    DASHBOARD_LOCAL_KEY: randomBytes(24).toString("base64url"),
    PORT: port,
    PUBLIC_ORIGIN: origin,
    API_PUBLIC_URL: origin,
    OWNER_DISCORD_ID: owner,
    SESSION_SECRET: randomBytes(48).toString("base64url"),
    BOT_CONNECTION_SECRET: secret
});
await import("./server.js");
