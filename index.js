// Client setup. The behaviour lives in events/, commands/ (prefix commands) and slashcmd/ (slash commands).
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ quiet: true });
require("./classes/certificates"); // before anything opens a connection
const { AllowedMentionsTypes, Client, Collection, EmbedBuilder, GatewayIntentBits, Partials } = require("discord.js");
const mongoose = require("mongoose");
const { Player } = require("./classes/music/player");
const { createGiveawaysManager } = require("./classes/giveaways");

for (const [name, help] of [["token", "the bot token from https://discord.com/developers/applications"], ["mongoPath", "the MongoDB address"]]) {
  if (!process.env[name]) {
    console.error(`"${name}" is missing. Copy example.env to .env and fill in ${help}.`);
    process.exit(1);
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // privileged: switch on in the developer portal
    GatewayIntentBits.GuildPresences, // privileged
    GatewayIntentBits.MessageContent, // privileged
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildExpressions,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.DirectMessages, // answers to the captcha
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember, Partials.Reaction, Partials.User],
  allowedMentions: { parse: [AllowedMentionsTypes.User, AllowedMentionsTypes.Role], repliedUser: false },
});

client.commands = new Collection();
client.slashCommands = new Collection();
client.snipes = new Collection();
client.filters = new Collection(); // word filter of each server
client.filtersLog = new Collection();
client.voicetemp = new Collection(); // channels made by "join to create"
client.color = require("./classes/colors.json");
client.player = new Player(client);
client.giveawaysManager = createGiveawaysManager(client);
/** Sends an embed that is written as a plain object. */
client.embed = (message, { color, footer, timestamp, thumbnail, ...options }) => {
  const embed = new EmbedBuilder(options);
  if (color) embed.setColor(color);
  if (footer) embed.setFooter({ text: footer.text, iconURL: footer.iconURL ?? undefined });
  if (timestamp) embed.setTimestamp(timestamp);
  if (thumbnail?.url) embed.setThumbnail(thumbnail.url);
  return message.channel.send({ embeds: [embed] });
};

const listFiles = (folder) =>
  fs
    .readdirSync(path.join(__dirname, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();

/** One broken file must not keep the rest of the bot from starting. */
function load(folder, register) {
  for (const file of listFiles(folder)) {
    try {
      register(require(file), path.basename(path.dirname(file)));
    } catch (error) {
      console.error(`Could not load ${path.relative(__dirname, file)}:`, error);
      process.exitCode = 1;
    }
  }
}

function loadAll() {
  load("commands", (command, category) => {
    if (command.name && command.execute) client.commands.set(command.name.toLowerCase(), { ...command, category });
  });
  load("slashcmd", (command, category) => {
    if (command.name && command.run) client.slashCommands.set(command.name, { ...command, category });
  });
  load("events", (event) => {
    const run = async (...args) => {
      try {
        await event.execute(client, ...args);
      } catch (error) {
        console.error(`Error in ${event.name}:`, error);
      }
    };
    if (event.once) client.once(event.name, run);
    else client.on(event.name, run);
  });
  require("./classes/logger")(client);
}

async function start() {
  loadAll();
  await mongoose.connect(process.env.mongoPath, { serverSelectionTimeoutMS: 30_000 });
  console.log("Connected to Mongo");
  try {
    await client.login(process.env.token);
  } catch (error) {
    if (/disallowed intents/i.test(error.message)) {
      console.error(
        "Discord refused the login. Open https://discord.com/developers/applications, choose the bot, " +
          'and switch on all three "Privileged Gateway Intents" on the Bot page.'
      );
    } else if (error.code === "TokenInvalid") {
      console.error("The bot token is not valid. Copy a new one from the developer portal into .env.");
    }
    throw error;
  }
}

client.on("error", (error) => console.error("Client error:", error));
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  for (const queue of [...client.player.queues.values()]) queue.destroy();
  await client.destroy();
  await mongoose.disconnect();
  process.exit(0);
}

module.exports = { client, loadAll, start };

if (!process.env.NECRO_TEST) {
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  start().catch((error) => {
    console.error("The bot could not start:", error.message);
    process.exit(1);
  });
}
