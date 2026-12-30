import { isPlainObject, validateJsonObject } from "./security.js";

const SNOWFLAKE = /^\d{17,20}$/;
const COMMAND_NAME = /^[a-z][a-z0-9:_-]{0,63}$/;

export function validateHeartbeat(value) {
    if (!isPlainObject(value) || typeof value.startedAt !== "string" || !Array.isArray(value.guilds)) {
        return { error: "Heartbeat must contain a startedAt timestamp and a guilds array." };
    }
    const startedAtMs = Date.parse(value.startedAt);
    if (!Number.isFinite(startedAtMs) || startedAtMs > Date.now() + 5000 || startedAtMs < Date.now() - 5 * 365 * 86400000) {
        return { error: "Heartbeat startedAt timestamp is invalid." };
    }
    if (value.guilds.length > 500) return { error: "Heartbeat contains too many servers." };

    const seen = new Set();
    const guilds = [];
    for (const guild of value.guilds) {
        if (!isPlainObject(guild) || typeof guild.id !== "string" || !SNOWFLAKE.test(guild.id)) {
            return { error: "Each server must have a valid Discord ID." };
        }
        if (seen.has(guild.id)) return { error: "Heartbeat contains duplicate server IDs." };
        seen.add(guild.id);
        if (typeof guild.name !== "string" || guild.name.length > 100) {
            return { error: "Each server name must be at most 100 characters." };
        }
        if (!Number.isSafeInteger(guild.memberCount) || guild.memberCount < 0 || guild.memberCount > 10000000) {
            return { error: "Each server must have a valid member count." };
        }
        guilds.push({
            guild_id: guild.id,
            guild_name: guild.name,
            member_count: guild.memberCount
        });
    }
    const clientId = typeof value.clientId === "string" && SNOWFLAKE.test(value.clientId) ? value.clientId : null;
    return { value: { startedAt: new Date(startedAtMs).toISOString(), guilds, clientId } };
}

/** What the dashboard may ask the bot. "run" and the other changes are recorded. */
const READS = ["servers", "overview", "cases", "tickets", "staff", "settings", "access", "commands", "members", "team", "looks"];
const CHANGES = ["run", "setAccess", "reviewLeave", "setTeam", "setLook"];

export function validateRequest(value) {
    if (!isPlainObject(value) || typeof value.method !== "string" || ![...READS, ...CHANGES].includes(value.method)) {
        return { error: "That request isn't supported. (PIR-706)" };
    }
    const params = value.params ?? {};
    const error = validateJsonObject(params, 8192);
    if (error) return { error };
    if (value.method === "run" && (typeof params.command !== "string" || !COMMAND_NAME.test(params.command))) {
        return { error: "A valid command name is required. (PIR-706)" };
    }
    return { value: { method: value.method, params, changes: CHANGES.includes(value.method) } };
}

export function validateResponse(value) {
    if (!isPlainObject(value) || typeof value.id !== "string" || typeof value.ok !== "boolean") {
        return { error: "A response must include an id and an ok flag." };
    }
    if (!value.ok) return { value: { id: value.id, ok: false, error: typeof value.error === "string" ? value.error.slice(0, 500) : "The bot could not do that." } };
    if (!isPlainObject(value.result)) return { error: "A response must include a result object." };
    return { value: { id: value.id, ok: true, result: value.result } };
}
