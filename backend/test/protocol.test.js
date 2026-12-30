import test from "node:test";
import assert from "node:assert/strict";
import { validateHeartbeat, validateRequest, validateResponse } from "../lib/protocol.js";

test("heartbeat validates and maps server fields", () => {
    const result = validateHeartbeat({
        startedAt: new Date(Date.now() - 60000).toISOString(),
        guilds: [{ id: "12345678901234567", name: "Piroma", memberCount: 42 }]
    });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.value.guilds[0], {
        guild_id: "12345678901234567",
        guild_name: "Piroma",
        member_count: 42
    });
});

test("only known requests reach the bot", () => {
    assert.equal(validateRequest({ method: "servers" }).value.changes, false);
    assert.equal(validateRequest({ method: "run", params: { command: "warn" } }).value.changes, true);
    assert.equal(validateRequest({ method: "team" }).value.changes, false);
    assert.equal(validateRequest({ method: "looks" }).value.changes, false);
    assert.equal(validateRequest({ method: "setLook", params: { name: "ticketpanel", values: { title: "Help" } } }).value.changes, true);
    assert.equal(validateRequest({ method: "setTeam", params: { memberId: "12345678901234567", level: 1 } }).value.changes, true);
    assert.match(validateRequest({ method: "eval" }).error, /isn't supported/);
    assert.match(validateRequest({ method: "constructor" }).error, /isn't supported/);
    assert.match(validateRequest({ method: "run", params: { command: "../x" } }).error, /valid command/);
    assert.match(validateRequest({ method: "cases", params: { apiKey: "secret" } }).error, /Do not store secrets/);
});

test("bot responses are shape checked", () => {
    assert.equal(validateResponse({ id: "a", ok: true, result: {} }).error, undefined);
    assert.match(validateResponse({ ok: true, result: {} }).error, /id/);
    assert.match(validateResponse({ id: "a", ok: true, result: 1 }).error, /result object/);
    assert.equal(validateResponse({ id: "a", ok: false, error: "No" }).value.error, "No");
});
