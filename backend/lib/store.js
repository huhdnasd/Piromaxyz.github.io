/** Where the dashboard keeps its own records: Supabase when hosted, memory in local mode. */

export function supabaseStore(supabase) {
    const check = async (query, operation) => {
        const { data, error } = await query;
        if (error) throw Object.assign(new Error(`Supabase operation failed: ${operation}`), { cause: error });
        return data;
    };
    const table = (name) => supabase.from(name);
    return {
        getStatus: () => check(table("bot_dashboard_status").select("online, started_at, last_heartbeat").eq("id", "primary").maybeSingle(), "read bot status"),
        setOnline: (startedAt, at) => check(table("bot_dashboard_status").upsert({ id: "primary", online: true, started_at: startedAt, last_heartbeat: at }, { onConflict: "id" }), "update bot heartbeat"),
        setOffline: (at) => check(table("bot_dashboard_status").update({ online: false, last_heartbeat: at }).eq("id", "primary"), "mark bot offline"),
        getGuilds: (ids) => check(table("bot_dashboard_guilds").select("guild_name, member_count").in("guild_id", ids).order("guild_name", { ascending: true }), "read approved servers"),
        async setGuilds(guilds, approvedIds, at) {
            if (guilds.length) {
                await check(table("bot_dashboard_guilds").upsert(guilds.map((guild) => ({ ...guild, updated_at: at })), { onConflict: "guild_id" }), "update approved servers");
            }
            const stale = approvedIds.filter((id) => !guilds.some((guild) => guild.guild_id === id));
            if (stale.length) await check(table("bot_dashboard_guilds").delete().in("guild_id", stale), "remove inactive servers");
        },
        addLog: (level, message) => check(table("bot_dashboard_logs").insert({ level, message }), "write log"),
        getLogs: async (limit) => await check(table("bot_dashboard_logs").select("id, level, message, created_at").order("created_at", { ascending: false }).limit(limit), "read logs") ?? [],
        startCommand: (row) => check(table("bot_dashboard_commands").insert({ ...row, status: "pending" }), "record command"),
        finishCommand: (id, status, result) => check(table("bot_dashboard_commands").update({ status, result, completed_at: new Date().toISOString() }).eq("id", id), "save command result"),
        async prune(logsBefore, commandsBefore) {
            await Promise.all([
                check(table("bot_dashboard_logs").delete().lt("created_at", logsBefore), "prune logs"),
                check(table("bot_dashboard_commands").delete().lt("created_at", commandsBefore), "prune commands")
            ]);
        }
    };
}

export function memoryStore() {
    let status = null;
    let guilds = [];
    let logs = [];
    let nextId = 1;
    return {
        getStatus: async () => status,
        setOnline: async (startedAt, at) => { status = { online: true, started_at: startedAt, last_heartbeat: at }; },
        setOffline: async (at) => { if (status) status = { ...status, online: false, last_heartbeat: at }; },
        getGuilds: async () => guilds,
        setGuilds: async (list) => { guilds = list; },
        addLog: async (level, message) => { logs = [{ id: nextId++, level, message, created_at: new Date().toISOString() }, ...logs].slice(0, 500); },
        getLogs: async (limit) => logs.slice(0, limit),
        startCommand: async () => {},
        finishCommand: async () => {},
        prune: async () => {}
    };
}
