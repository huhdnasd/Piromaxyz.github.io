# Piroma

The website and web dashboard for Piroma, a Discord bot for moderation, tickets, staff records and Roblox roles. The bot itself runs separately.

## What's here

- **Public site**: plain HTML, CSS and JavaScript on GitHub Pages. There is no build step.
- **Dashboard** (`dashboard.html`): people sign in with Discord and manage the servers where the bot gives them staff access or higher, or where the owner added them on the Team page. Every action runs through the bot as that person, so the bot's own access rules decide what is allowed. Admins can also change how the ticket menu, tickets and verification panel look on the Customize page.
- **Website settings** (`admin.html`): prices, reviews and incidents. Owner only.
- **Backend** (`backend/`): handles sign-in and passes requests to the bot. The bot connects out to it, so no ports need to be open on the bot's computer. The bot has to be running for sign-in and the dashboard to work.

## Run the dashboard on your own computer

You need Node 22 or newer and a copy of this repository on the same computer as the bot.

```bash
cd backend
npm ci
npm run local -- ~/Downloads/piroma-bot
```

The first run adds `DASHBOARD_URL` and `DASHBOARD_SECRET` to the bot's `.env`. Restart the bot, then open the private link printed in the terminal. Only this computer can reach the dashboard, and that link signs in as the first ID in the bot's `OWNER_IDS`.

## Put it online so others can sign in

1. In the Discord Developer Portal, open the bot's application and add `https://api.piroma.xyz/auth/discord/callback` as an OAuth2 redirect.
2. In the Supabase project named in `render.yaml`, run `backend/migrations/001_bot_dashboard.sql` in the SQL Editor. The website settings use the same project (see below).
3. Deploy `backend/` with `render.yaml` and fill in the values from `backend/.env.example` in your host's secret settings. Point `api.piroma.xyz` at it.
4. In the bot's `.env`, set `DASHBOARD_URL=https://api.piroma.xyz` and set `DASHBOARD_SECRET` to the same value as the backend's `BOT_CONNECTION_SECRET`. Restart the bot.
5. For Roblox verification, add `https://api.piroma.xyz/callback` as a redirect URL in the Roblox application, and set the bot's `ROBLOX_REDIRECT_URL` to the same address.
6. Put the bot's Application ID in `DISCORD_APP_ID` in `js/bot-dashboard-config.js`. Until then, the "Add Piroma" buttons open the support server unless the backend is online to supply it.

## Update the command list

`js/commands-data.js` is written from the bot's own code. After changing commands, run this in the bot's folder and give it the path to this repository:

```bash
npm run export-commands -- /path/to/Piromaxyz.github.io
```

## Tests

```bash
cd backend && npm test
```

## Admin site setup

The admin page and public site read settings from the `public.site_settings` table in Supabase. Run [`backend/migrations/002_site_settings.sql`](backend/migrations/002_site_settings.sql), then [`backend/migrations/003_site_settings_email_admin.sql`](backend/migrations/003_site_settings_email_admin.sql) in the Supabase SQL Editor for the project configured in `js/site-data.js`.

The migrations seed the public settings row and permit public reads. Updates are restricted by row-level security to authenticated users whose `app_metadata.role` is `admin`, or the account `tal.lewis30@gmail.com`. If the table was just created and the page still reports it is missing, refresh the Supabase API schema cache or wait briefly for it to reload.
