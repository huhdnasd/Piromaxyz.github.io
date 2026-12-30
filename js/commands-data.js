// Made by the bot's "npm run export-commands". Don't edit by hand.
export const COMMANDS = [
 {
  "name": "help",
  "aliases": [
   "commands"
  ],
  "desc": "List commands",
  "usage": "[command]",
  "category": "General",
  "level": "Everyone",
  "slash": true,
  "options": [
   {
    "name": "command",
    "desc": "Command",
    "required": false
   }
  ]
 },
 {
  "name": "ping",
  "aliases": [],
  "desc": "Check the bot is responding",
  "usage": "",
  "category": "General",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "say",
  "aliases": [],
  "desc": "Post a message as the bot",
  "usage": "[#channel] <text>",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "text",
    "desc": "Text",
    "required": true
   },
   {
    "name": "channel",
    "desc": "Which channel?",
    "required": false
   }
  ]
 },
 {
  "name": "embed",
  "aliases": [],
  "desc": "Post an embed as the bot",
  "usage": "[#channel] <title> | <text>",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "title",
    "desc": "Title",
    "required": true
   },
   {
    "name": "text",
    "desc": "Text",
    "required": true
   },
   {
    "name": "channel",
    "desc": "Where to post",
    "required": false
   }
  ]
 },
 {
  "name": "dm",
  "aliases": [],
  "desc": "Send someone a DM from the bot",
  "usage": "<user> <text>",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "text",
    "desc": "Text",
    "required": true
   }
  ]
 },
 {
  "name": "status",
  "aliases": [
   "setstatus"
  ],
  "desc": "Change the bot's status in every server. Only for whoever runs the bot",
  "usage": "<playing | watching | listening | competing | custom> <text> | <online | idle | dnd | invisible> | clear",
  "category": "General",
  "level": "Bot host",
  "slash": false,
  "options": [
   {
    "name": "type",
    "desc": "What to change",
    "required": true,
    "choices": [
     "playing",
     "watching",
     "listening",
     "competing",
     "custom",
     "online",
     "idle",
     "dnd",
     "invisible",
     "clear"
    ]
   },
   {
    "name": "text",
    "desc": "The status text",
    "required": false
   }
  ]
 },
 {
  "name": "config",
  "aliases": [
   "settings"
  ],
  "desc": "View or change settings",
  "usage": "[setting] [value | off]",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "setting",
    "desc": "Which setting? Leave empty to see them all",
    "required": false
   },
   {
    "name": "value",
    "desc": "The new value, or off",
    "required": false
   }
  ]
 },
 {
  "name": "plan",
  "aliases": [
   "premium"
  ],
  "desc": "Show this server's plan, what it includes and how to upgrade",
  "usage": "",
  "category": "General",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "redeem",
  "aliases": [
   "buy",
   "upgrade"
  ],
  "desc": "Show how to buy Premium or turn on one you bought",
  "usage": "",
  "category": "General",
  "level": "Everyone",
  "slash": false,
  "options": []
 },
 {
  "name": "setplan",
  "aliases": [],
  "desc": "Change a server's plan, or list every server's plan. Only for whoever runs the bot",
  "usage": "[server id] [free | premium | premium+]",
  "category": "General",
  "level": "Bot host",
  "slash": true,
  "options": [
   {
    "name": "server_id",
    "desc": "From /plan in their server. Leave empty to list every server",
    "required": false
   },
   {
    "name": "plan",
    "desc": "Their new plan",
    "required": false,
    "choices": [
     "free",
     "premium",
     "premium+"
    ]
   }
  ]
 },
 {
  "name": "customize",
  "aliases": [
   "customise"
  ],
  "desc": "Change how your panels, tickets and welcome messages look",
  "usage": "[ticketpanel | ticket | welcome | goodbye | verifypanel]",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "what",
    "desc": "Leave empty to start with the ticket menu",
    "required": false,
    "choices": [
     "ticketpanel",
     "ticket",
     "welcome",
     "goodbye",
     "verifypanel"
    ]
   }
  ]
 },
 {
  "name": "welcome",
  "aliases": [],
  "desc": "Post a message when someone joins",
  "usage": "[#channel | test | off]",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "channel",
    "desc": "Where to post it. Leave empty to see what's set",
    "required": false
   },
   {
    "name": "action",
    "desc": "Send yourself a test, or turn it off",
    "required": false,
    "choices": [
     "test",
     "off"
    ]
   }
  ]
 },
 {
  "name": "goodbye",
  "aliases": [],
  "desc": "Post a message when someone leaves",
  "usage": "[#channel | test | off]",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "channel",
    "desc": "Where to post it. Leave empty to see what's set",
    "required": false
   },
   {
    "name": "action",
    "desc": "Send yourself a test, or turn it off",
    "required": false,
    "choices": [
     "test",
     "off"
    ]
   }
  ]
 },
 {
  "name": "access",
  "aliases": [
   "permissions",
   "perms"
  ],
  "desc": "Choose who can use each command",
  "usage": "[command | category | user]",
  "category": "Owner",
  "level": "Owner",
  "slash": true,
  "options": [
   {
    "name": "name",
    "desc": "A command or category",
    "required": false
   },
   {
    "name": "user",
    "desc": "See what this person can use",
    "required": false
   }
  ]
 },
 {
  "name": "keys",
  "aliases": [],
  "desc": "Privately add this server's Roblox and Bloxlink keys",
  "usage": "",
  "category": "Owner",
  "level": "Owner",
  "slash": true,
  "options": []
 },
 {
  "name": "verify",
  "aliases": [
   "getroles"
  ],
  "desc": "Link your Roblox account and get your roles",
  "usage": "",
  "category": "Roblox",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "unlink",
  "aliases": [],
  "desc": "Unlink your Roblox account in every server",
  "usage": "",
  "category": "Roblox",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "verifypanel",
  "aliases": [],
  "desc": "Post a Verify button here",
  "usage": "",
  "category": "Roblox",
  "level": "Admin",
  "slash": false,
  "options": []
 },
 {
  "name": "update",
  "aliases": [],
  "desc": "Sync someone's Roblox roles",
  "usage": "<user>",
  "category": "Roblox",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "updateall",
  "aliases": [],
  "desc": "Sync everyone in the server",
  "usage": "",
  "category": "Roblox",
  "level": "Admin",
  "slash": false,
  "options": []
 },
 {
  "name": "setgroup",
  "aliases": [],
  "desc": "Set the main Roblox group",
  "usage": "<group id>",
  "category": "Roblox",
  "level": "Owner",
  "slash": false,
  "options": [
   {
    "name": "group_id",
    "desc": "Group id",
    "required": true
   }
  ]
 },
 {
  "name": "bind",
  "aliases": [],
  "desc": "Give a role for a group rank. Use rank 0 for people outside the group",
  "usage": "<rank | min-max | all> <role> [group id]",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "rank",
    "desc": "A rank, a range such as 10-50, or all",
    "required": true
   },
   {
    "name": "role",
    "desc": "Role to give",
    "required": true
   },
   {
    "name": "group_id",
    "desc": "Only for a group other than the main one",
    "required": false
   }
  ]
 },
 {
  "name": "bindall",
  "aliases": [],
  "desc": "Match every group rank to a role with the same name, creating missing roles",
  "usage": "confirm",
  "category": "Roblox",
  "level": "Owner",
  "slash": false,
  "options": [
   {
    "name": "confirm",
    "desc": "Leave empty to preview first",
    "required": false
   }
  ]
 },
 {
  "name": "binds",
  "aliases": [],
  "desc": "List group binds",
  "usage": "",
  "category": "Roblox",
  "level": "Staff",
  "slash": false,
  "options": []
 },
 {
  "name": "unbind",
  "aliases": [],
  "desc": "Remove a bind",
  "usage": "<bind id>",
  "category": "Roblox",
  "level": "Admin",
  "slash": false,
  "options": [
   {
    "name": "bind_id",
    "desc": "Bind id",
    "required": true
   }
  ]
 },
 {
  "name": "roblox",
  "aliases": [
   "rinfo"
  ],
  "desc": "Look up a Roblox profile",
  "usage": "<user | Roblox name | id:123>",
  "category": "Roblox",
  "level": "Everyone",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": false
   }
  ]
 },
 {
  "name": "reverse",
  "aliases": [
   "discordof"
  ],
  "desc": "Find the Discord accounts linked to a Roblox user",
  "usage": "<Roblox name | id:123>",
  "category": "Roblox",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "name",
    "desc": "Roblox name, or id:123",
    "required": true
   }
  ]
 },
 {
  "name": "group",
  "aliases": [],
  "desc": "Show a Roblox group",
  "usage": "[group id]",
  "category": "Roblox",
  "level": "Everyone",
  "slash": true,
  "options": [
   {
    "name": "group_id",
    "desc": "Group id",
    "required": false
   }
  ]
 },
 {
  "name": "setrank",
  "aliases": [],
  "desc": "Set someone's group rank",
  "usage": "<user> <rank name or number>",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   },
   {
    "name": "rank",
    "desc": "Rank name or number",
    "required": true
   }
  ]
 },
 {
  "name": "rankup",
  "aliases": [],
  "desc": "Move someone up one group rank",
  "usage": "<user>",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   }
  ]
 },
 {
  "name": "rankdown",
  "aliases": [],
  "desc": "Move someone down one group rank",
  "usage": "<user>",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   }
  ]
 },
 {
  "name": "joinrequests",
  "aliases": [
   "requests"
  ],
  "desc": "List pending group join requests",
  "usage": "",
  "category": "Roblox",
  "level": "Staff",
  "slash": true,
  "options": []
 },
 {
  "name": "accept",
  "aliases": [],
  "desc": "Accept a group join request",
  "usage": "<user | Roblox name>",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   }
  ]
 },
 {
  "name": "decline",
  "aliases": [],
  "desc": "Decline a group join request",
  "usage": "<user | Roblox name>",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   }
  ]
 },
 {
  "name": "whois",
  "aliases": [
   "who-is",
   "userinfo",
   "ui"
  ],
  "desc": "Show someone's Discord and Roblox details",
  "usage": "[user]",
  "category": "General",
  "level": "Everyone",
  "slash": false,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": false
   }
  ]
 },
 {
  "name": "warn",
  "aliases": [],
  "desc": "Warn someone",
  "usage": "<user> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "warnings",
  "aliases": [
   "warns"
  ],
  "desc": "List active warnings",
  "usage": "<user>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "delwarn",
  "aliases": [
   "unwarn"
  ],
  "desc": "Remove one warning",
  "usage": "<case number>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": false,
  "options": [
   {
    "name": "case_number",
    "desc": "Case number",
    "required": true
   }
  ]
 },
 {
  "name": "clearwarns",
  "aliases": [],
  "desc": "Remove all of someone's warnings",
  "usage": "<user>",
  "category": "Moderation",
  "level": "Admin",
  "slash": false,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "mute",
  "aliases": [
   "timeout"
  ],
  "desc": "Time someone out, for up to 28 days",
  "usage": "<user> <length> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "length",
    "desc": "Such as 10m, 2h or 1d12h",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "unmute",
  "aliases": [
   "untimeout"
  ],
  "desc": "End a timeout",
  "usage": "<user> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "kick",
  "aliases": [],
  "desc": "Kick someone",
  "usage": "<user> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "ban",
  "aliases": [],
  "desc": "Ban someone. Works by ID if they've left",
  "usage": "<user> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "tempban",
  "aliases": [],
  "desc": "Ban someone for a set time",
  "usage": "<user> <length> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "length",
    "desc": "Such as 10m, 2h or 1d12h",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "softban",
  "aliases": [],
  "desc": "Kick someone and delete their last day of messages",
  "usage": "<user> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": false,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "unban",
  "aliases": [],
  "desc": "Unban someone",
  "usage": "<user id> [reason]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "purge",
  "aliases": [
   "clear"
  ],
  "desc": "Delete recent messages, optionally from one user",
  "usage": "<1-100> [user]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "amount",
    "desc": "How many messages, 1 to 100",
    "required": true
   },
   {
    "name": "user",
    "desc": "Only delete this person's messages",
    "required": false
   }
  ]
 },
 {
  "name": "slowmode",
  "aliases": [],
  "desc": "Set slowmode, or 0 to turn it off",
  "usage": "<length | 0>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "length",
    "desc": "Such as 10s or 5m, or 0 to turn it off",
    "required": true
   }
  ]
 },
 {
  "name": "lock",
  "aliases": [],
  "desc": "Stop members talking in a channel",
  "usage": "[channel]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "channel",
    "desc": "Which channel?",
    "required": false
   }
  ]
 },
 {
  "name": "unlock",
  "aliases": [],
  "desc": "Undo a lock",
  "usage": "[channel]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "channel",
    "desc": "Which channel?",
    "required": false
   }
  ]
 },
 {
  "name": "nick",
  "aliases": [],
  "desc": "Change a nickname. Leave it blank to reset",
  "usage": "<user> [name]",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "name",
    "desc": "Name",
    "required": false
   }
  ]
 },
 {
  "name": "role",
  "aliases": [],
  "desc": "Add or remove a role",
  "usage": "<add | remove> <user> <role>",
  "category": "Moderation",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": true,
    "choices": [
     "add",
     "remove"
    ]
   },
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "role",
    "desc": "Which role?",
    "required": true
   }
  ]
 },
 {
  "name": "voice",
  "aliases": [],
  "desc": "Mute, unmute, deafen, undeafen or disconnect someone in voice",
  "usage": "<action> <user>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": false,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": true,
    "choices": [
     "mute",
     "unmute",
     "deafen",
     "undeafen",
     "disconnect"
    ]
   },
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "case",
  "aliases": [],
  "desc": "Show a case",
  "usage": "<number>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "number",
    "desc": "Number",
    "required": true
   }
  ]
 },
 {
  "name": "reason",
  "aliases": [],
  "desc": "Change a case's reason",
  "usage": "<number> <reason>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "number",
    "desc": "Number",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": true
   }
  ]
 },
 {
  "name": "history",
  "aliases": [
   "modlogs"
  ],
  "desc": "Show all of someone's cases",
  "usage": "<user>",
  "category": "Moderation",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "automod",
  "aliases": [],
  "desc": "Filter invites, spam, mass mentions and words",
  "usage": "<invites | spam> <on | off> | mentions <number | off> | words <add | remove> <word>",
  "category": "Moderation",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "rule",
    "desc": "Leave empty to see the current rules",
    "required": false,
    "choices": [
     "invites",
     "spam",
     "mentions",
     "words"
    ]
   },
   {
    "name": "value",
    "desc": "on, off, a number, or add/remove and a word",
    "required": false
   }
  ]
 },
 {
  "name": "promote",
  "aliases": [],
  "desc": "Promote staff by one group rank, or by the role you mention",
  "usage": "<user> [@role] [reason]",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "role",
    "desc": "Which role?",
    "required": false
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "demote",
  "aliases": [],
  "desc": "Demote staff by one group rank, or by the role you mention",
  "usage": "<user> [@role] [reason]",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "role",
    "desc": "Which role?",
    "required": false
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "infract",
  "aliases": [],
  "desc": "Record a staff infraction. Types: Notice, Warning, Strike, Suspension, Demotion, Termination",
  "usage": "<user> <type> <reason>",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "type",
    "desc": "Type of infraction",
    "required": true,
    "choices": [
     "Notice",
     "Warning",
     "Strike",
     "Suspension",
     "Demotion",
     "Termination"
    ]
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": true
   }
  ]
 },
 {
  "name": "infractions",
  "aliases": [],
  "desc": "List infractions",
  "usage": "[user]",
  "category": "Staff",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": false
   }
  ]
 },
 {
  "name": "uninfract",
  "aliases": [
   "revokeinfraction"
  ],
  "desc": "Remove an infraction",
  "usage": "<number>",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "number",
    "desc": "Number",
    "required": true
   }
  ]
 },
 {
  "name": "note",
  "aliases": [
   "notes"
  ],
  "desc": "Keep private staff notes on someone",
  "usage": "<add | list | remove> <user | note number> [text]",
  "category": "Staff",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": true,
    "choices": [
     "add",
     "list",
     "remove"
    ]
   },
   {
    "name": "user",
    "desc": "For add and list",
    "required": false
   },
   {
    "name": "number",
    "desc": "Note number, for remove",
    "required": false
   },
   {
    "name": "text",
    "desc": "The note, for add",
    "required": false
   }
  ]
 },
 {
  "name": "stafflogs",
  "aliases": [
   "logs"
  ],
  "desc": "Show promotions, infractions, rank changes and leave",
  "usage": "[user]",
  "category": "Staff",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": false
   }
  ]
 },
 {
  "name": "loa",
  "aliases": [],
  "desc": "Request, end or list leave of absence",
  "usage": "<length> <reason> | end | list",
  "category": "Staff",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "length",
    "desc": "Such as 7d, or end, or list",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "activity",
  "aliases": [],
  "desc": "Show what someone on staff did this week, or everyone's",
  "usage": "[user | top]",
  "category": "Staff",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Leave empty for your own",
    "required": false
   },
   {
    "name": "view",
    "desc": "Or see everyone",
    "required": false,
    "choices": [
     "top"
    ]
   }
  ]
 },
 {
  "name": "quota",
  "aliases": [],
  "desc": "Set weekly staff goals. A report is posted every week",
  "usage": "[messages | tickets | actions | report] [number | off]",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "goal",
    "desc": "Leave empty to see the goals",
    "required": false,
    "choices": [
     "messages",
     "tickets",
     "actions",
     "report"
    ]
   },
   {
    "name": "number",
    "desc": "How many a week, or off",
    "required": false
   }
  ]
 },
 {
  "name": "shift",
  "aliases": [],
  "desc": "Start, pause or end your shift, and see hours",
  "usage": "<start | break | end | status | top>",
  "category": "Staff",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": true,
    "choices": [
     "start",
     "break",
     "end",
     "status",
     "top"
    ]
   }
  ]
 },
 {
  "name": "suspend",
  "aliases": [],
  "desc": "Take away someone's staff roles for a set time",
  "usage": "<user> <length> <reason>",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "length",
    "desc": "Such as 10m, 2h or 1d12h",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": true
   }
  ]
 },
 {
  "name": "unsuspend",
  "aliases": [],
  "desc": "End a suspension early and give the roles back",
  "usage": "<user>",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "apply",
  "aliases": [],
  "desc": "Apply to join the staff team",
  "usage": "",
  "category": "Staff",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "appform",
  "aliases": [
   "appforms"
  ],
  "desc": "Set up staff application forms, or post the menu here",
  "usage": "[add | edit | panel] [name]",
  "category": "Staff",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "Leave empty to list the forms",
    "required": false,
    "choices": [
     "add",
     "edit",
     "panel"
    ]
   },
   {
    "name": "name",
    "desc": "The form's name, for add and edit",
    "required": false
   }
  ]
 },
 {
  "name": "check",
  "aliases": [],
  "desc": "Look for warning signs on someone's Roblox account",
  "usage": "<user>",
  "category": "Roblox",
  "level": "Moderator",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "A mention, Discord ID or Roblox name",
    "required": true
   }
  ]
 },
 {
  "name": "screening",
  "aliases": [],
  "desc": "Choose what background checks look for",
  "usage": "[age | addgroup | removegroup | auto] [value]",
  "category": "Roblox",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "setting",
    "desc": "Leave empty to see them all",
    "required": false,
    "choices": [
     "age",
     "addgroup",
     "removegroup",
     "auto"
    ]
   },
   {
    "name": "value",
    "desc": "Days, a Roblox group ID or link, or on/off",
    "required": false
   }
  ]
 },
 {
  "name": "punishments",
  "aliases": [],
  "desc": "Punish people automatically when they reach a number of warnings",
  "usage": "[add | remove] [warnings] [mute | kick | ban | tempban] [length]",
  "category": "Moderation",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "change",
    "desc": "Leave empty to see the rules",
    "required": false,
    "choices": [
     "add",
     "remove"
    ]
   },
   {
    "name": "warnings",
    "desc": "How many warnings",
    "required": false
   },
   {
    "name": "action",
    "desc": "What happens",
    "required": false,
    "choices": [
     "mute",
     "kick",
     "ban",
     "tempban"
    ]
   },
   {
    "name": "length",
    "desc": "For mute and tempban, such as 1h or 7d",
    "required": false
   }
  ]
 },
 {
  "name": "giveaway",
  "aliases": [
   "gw"
  ],
  "desc": "Run a giveaway, pick winners early or reroll one",
  "usage": "<start | end | reroll | list> [length | number] [winners] [@role] [prize]",
  "category": "General",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": true,
    "choices": [
     "start",
     "end",
     "reroll",
     "list"
    ]
   },
   {
    "name": "prize",
    "desc": "For start: what they win",
    "required": false
   },
   {
    "name": "length",
    "desc": "For start: such as 1h or 7d",
    "required": false
   },
   {
    "name": "winners",
    "desc": "For start: how many winners. 1 if empty",
    "required": false
   },
   {
    "name": "role",
    "desc": "For start: a role people need to enter",
    "required": false
   },
   {
    "name": "number",
    "desc": "For end and reroll: the giveaway number",
    "required": false
   }
  ]
 },
 {
  "name": "ticket",
  "aliases": [
   "new"
  ],
  "desc": "Open a ticket",
  "usage": "",
  "category": "Tickets",
  "level": "Everyone",
  "slash": true,
  "options": []
 },
 {
  "name": "ticketpanel",
  "aliases": [],
  "desc": "Post the ticket menu here",
  "usage": "[title | text]",
  "category": "Tickets",
  "level": "Admin",
  "slash": false,
  "options": [
   {
    "name": "title",
    "desc": "Title",
    "required": false
   },
   {
    "name": "text",
    "desc": "Text",
    "required": false
   }
  ]
 },
 {
  "name": "tickettype",
  "aliases": [
   "tickettypes"
  ],
  "desc": "Set up ticket types: roles, category, questions and messages",
  "usage": "[add | edit] [name]",
  "category": "Tickets",
  "level": "Admin",
  "slash": false,
  "options": [
   {
    "name": "action",
    "desc": "What to do",
    "required": false,
    "choices": [
     "add",
     "edit"
    ]
   },
   {
    "name": "name",
    "desc": "Name",
    "required": false
   }
  ]
 },
 {
  "name": "close",
  "aliases": [],
  "desc": "Close this ticket and save a transcript",
  "usage": "[reason]",
  "category": "Tickets",
  "level": "Everyone",
  "slash": true,
  "options": [
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "closerequest",
  "aliases": [],
  "desc": "Ask the opener if the ticket can be closed",
  "usage": "[reason]",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "reopen",
  "aliases": [],
  "desc": "Reopen this closed ticket",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": false,
  "options": []
 },
 {
  "name": "delete",
  "aliases": [],
  "desc": "Delete this closed ticket's channel",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": false,
  "options": []
 },
 {
  "name": "claim",
  "aliases": [],
  "desc": "Take this ticket",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": []
 },
 {
  "name": "unclaim",
  "aliases": [],
  "desc": "Give up this ticket",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": false,
  "options": []
 },
 {
  "name": "transfer",
  "aliases": [],
  "desc": "Hand this ticket to another staff member",
  "usage": "<user>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "move",
  "aliases": [],
  "desc": "Change this ticket's type and who handles it",
  "usage": "<ticket type>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "ticket_type",
    "desc": "Ticket type",
    "required": true
   }
  ]
 },
 {
  "name": "priority",
  "aliases": [],
  "desc": "Set how urgent this ticket is",
  "usage": "<low | normal | high | urgent>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "level",
    "desc": "How urgent?",
    "required": true,
    "choices": [
     "low",
     "normal",
     "high",
     "urgent"
    ]
   }
  ]
 },
 {
  "name": "add",
  "aliases": [],
  "desc": "Add someone to this ticket",
  "usage": "<user>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "remove",
  "aliases": [],
  "desc": "Remove someone from this ticket",
  "usage": "<user>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "rename",
  "aliases": [],
  "desc": "Rename this ticket's channel",
  "usage": "<name>",
  "category": "Tickets",
  "level": "Staff",
  "slash": false,
  "options": [
   {
    "name": "name",
    "desc": "Name",
    "required": true
   }
  ]
 },
 {
  "name": "transcript",
  "aliases": [],
  "desc": "Get a copy of this ticket so far",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": []
 },
 {
  "name": "reply",
  "aliases": [],
  "desc": "Send a saved reply in this ticket",
  "usage": "<name>",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "name",
    "desc": "Name",
    "required": true
   }
  ]
 },
 {
  "name": "savedreply",
  "aliases": [
   "savedreplies"
  ],
  "desc": "Save answers that staff can send in tickets with one command",
  "usage": "[add | remove] [name] [text]",
  "category": "Tickets",
  "level": "Admin",
  "slash": true,
  "options": [
   {
    "name": "action",
    "desc": "Leave empty to list them",
    "required": false,
    "choices": [
     "add",
     "remove"
    ]
   },
   {
    "name": "name",
    "desc": "One word",
    "required": false
   },
   {
    "name": "text",
    "desc": "The reply, for add",
    "required": false
   }
  ]
 },
 {
  "name": "tickets",
  "aliases": [],
  "desc": "List open tickets",
  "usage": "",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": []
 },
 {
  "name": "ticketstats",
  "aliases": [],
  "desc": "Show ticket numbers, ratings and top staff",
  "usage": "[user]",
  "category": "Tickets",
  "level": "Staff",
  "slash": true,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": false
   }
  ]
 },
 {
  "name": "ticketblock",
  "aliases": [],
  "desc": "Stop someone opening tickets",
  "usage": "<user> [reason]",
  "category": "Tickets",
  "level": "Moderator",
  "slash": false,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   },
   {
    "name": "reason",
    "desc": "Why?",
    "required": false
   }
  ]
 },
 {
  "name": "ticketunblock",
  "aliases": [],
  "desc": "Let someone open tickets again",
  "usage": "<user>",
  "category": "Tickets",
  "level": "Moderator",
  "slash": false,
  "options": [
   {
    "name": "user",
    "desc": "Who?",
    "required": true
   }
  ]
 },
 {
  "name": "ticketinfo",
  "aliases": [],
  "desc": "Look up a ticket by number",
  "usage": "<number>",
  "category": "Tickets",
  "level": "Staff",
  "slash": false,
  "options": [
   {
    "name": "number",
    "desc": "Number",
    "required": true
   }
  ]
 }
];
export const SETTINGS = [
 {
  "key": "prefix",
  "kind": "text",
  "desc": "Command prefix"
 },
 {
  "key": "staffrole",
  "kind": "role",
  "desc": "Can use staff commands and see tickets"
 },
 {
  "key": "modrole",
  "kind": "role",
  "desc": "Can use moderation commands"
 },
 {
  "key": "adminrole",
  "kind": "role",
  "desc": "Can use admin commands"
 },
 {
  "key": "verifiedrole",
  "kind": "role",
  "desc": "Given to verified members"
 },
 {
  "key": "unverifiedrole",
  "kind": "role",
  "desc": "Given to unverified members"
 },
 {
  "key": "loarole",
  "kind": "role",
  "desc": "Given to staff on leave"
 },
 {
  "key": "shiftrole",
  "kind": "role",
  "desc": "Given to staff while they're on shift. Needs Premium"
 },
 {
  "key": "nickname",
  "kind": "text",
  "desc": "Nickname format: {roblox-name}, {display-name}, {group-rank}, {discord-name}"
 },
 {
  "key": "welcomechannel",
  "kind": "channel",
  "desc": "Where to welcome people who join. Off until you pick one"
 },
 {
  "key": "goodbyechannel",
  "kind": "channel",
  "desc": "Where to say who left. Off until you pick one"
 },
 {
  "key": "modlog",
  "kind": "channel",
  "desc": "Moderation cases"
 },
 {
  "key": "serverlog",
  "kind": "channel",
  "desc": "Joins, leaves, edits, deletions, DMs and say"
 },
 {
  "key": "stafflog",
  "kind": "channel",
  "desc": "Rank changes, join requests, leave, shifts and weekly activity"
 },
 {
  "key": "checklog",
  "kind": "channel",
  "desc": "Automatic background check alerts"
 },
 {
  "key": "promotions",
  "kind": "channel",
  "desc": "Promotion and demotion posts"
 },
 {
  "key": "infractions",
  "kind": "channel",
  "desc": "Staff infraction posts"
 },
 {
  "key": "loachannel",
  "kind": "channel",
  "desc": "Leave requests to review"
 },
 {
  "key": "ticketlog",
  "kind": "channel",
  "desc": "Ticket transcripts"
 },
 {
  "key": "ticketcategory",
  "kind": "category",
  "desc": "Where ticket channels go, unless the ticket type has its own category"
 },
 {
  "key": "ticketlimit",
  "kind": "number",
  "desc": "Open tickets allowed per person, 1 to 10. Default 1"
 },
 {
  "key": "ticketping",
  "kind": "switch",
  "desc": "Ping the support roles when a ticket opens: on or off. Default on"
 },
 {
  "key": "ticketautoclose",
  "kind": "duration",
  "desc": "Close tickets after this long with no messages, such as 3d. Default off"
 },
 {
  "key": "ticketdelete",
  "kind": "duration",
  "desc": "Delete closed ticket channels after this long. Default 1d"
 }
];
