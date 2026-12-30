/** Where the dashboard API runs. In local mode the same server sends this page. */
export const BOT_API_BASE_URL = ["localhost", "127.0.0.1"].includes(location.hostname)
    ? location.origin
    : "https://api.piroma.xyz";

/**
 * The Application ID from the bot's General Information page in the Discord Developer Portal.
 * It's public. Until it's filled in, "Add Piroma" opens the support server.
 */
export const DISCORD_APP_ID = "1563757670849056899";
export const INVITE_PERMISSIONS = "1099943767062";
export const SUPPORT_URL = "https://discord.gg/TvcK4Ak4zN";

export const inviteUrl = (appId = DISCORD_APP_ID, guildId = "") => (/^\d{17,20}$/.test(appId ?? "")
    ? `https://discord.com/oauth2/authorize?client_id=${appId}&scope=bot+applications.commands&permissions=${INVITE_PERMISSIONS}${guildId ? `&guild_id=${guildId}` : ""}`
    : SUPPORT_URL);
