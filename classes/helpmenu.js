// The help menu that the prefix command and /help share.
const {
  ActionRowBuilder, ApplicationCommandOptionType, ApplicationCommandType, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags,
  StringSelectMenuBuilder,
} = require("discord.js");
const { asset } = require("./canvas");
const { suggest } = require("./suggest");
const { chunk, isOwner, truncate } = require("./util");

const COLOR = "#5865F2";
const PAGE_SIZE = 15;
const IDLE_TIME = 5 * 60_000;

const CATEGORIES = {
  music: { name: "Music", emoji: "🎵", about: "Songs, playlists, radio and your own files" },
  administration: { name: "Administration", emoji: "🛡️", about: "Bans, mutes, warnings, roles and backups" },
  serversetup: { name: "Server setup", emoji: "🔧", about: "Welcome messages, captcha, filters and starboard" },
  giveaway: { name: "Giveaways", emoji: "🎉", about: "Start, pause and reroll giveaways" },
  levels: { name: "Levels", emoji: "📜", about: "Ranks and the leaderboard" },
  fun: { name: "Fun", emoji: "🎮", about: "Guessing games, jokes and anime" },
  images: { name: "Images", emoji: "🖼️", about: "Edit pictures and make memes" },
  gameinfo: { name: "Game info", emoji: "🕹️", about: "Genshin, Pokémon and League of Legends" },
  utility: { name: "Utility", emoji: "🛠️", about: "Search, translate, to-do lists and server info" },
  owner: { name: "Owner", emoji: "🔒", about: "Only for the owner of the bot" },
};

const isChat = (command) => (command.type ?? ApplicationCommandType.ChatInput) === ApplicationCommandType.ChatInput;
const withPrefix = (prefix, name) => (/[\p{L}\p{N}]$/u.test(prefix) ? `${prefix} ${name}` : `${prefix}${name}`);
const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Every command once, also when it exists with the prefix and as a slash command. */
function listCommands(client, userId) {
  const all = new Map();
  const entry = (command, key) => {
    // The prefix help command lies outside of the category folders.
    const category = command.category === "commands" ? "utility" : command.category;
    if (!all.has(key)) all.set(key, { name: command.name, category, description: command.description });
    return all.get(key);
  };
  for (const command of client.commands.values()) entry(command, command.name.toLowerCase()).text = command;
  for (const command of client.slashCommands.values()) {
    if (isChat(command)) entry(command, command.name).slash = command;
    else entry(command, `app:${command.name}`).app = command;
  }
  return [...all.values()].filter(({ category }) => category !== "owner" || isOwner(userId)).sort((a, b) => (b.name === "play") - (a.name === "play") || a.name.localeCompare(b.name));
}

function groups(client, userId) {
  const commands = listCommands(client, userId);
  // A category that is not described above still gets its place in the menu.
  const keys = [...new Set([...Object.keys(CATEGORIES), ...commands.map(({ category }) => category)])];
  return keys
    .map((key) => ({ key, name: sentence(key), emoji: "📁", about: "", ...CATEGORIES[key], commands: commands.filter(({ category }) => category === key) }))
    .filter(({ commands: list }) => list.length);
}

/** Finds "Server setup", "serversetup" and "giveaways". */
function findGroup(list, query) {
  const simplify = (text) => text.toLowerCase().replace(/[^a-z]/g, "");
  const wanted = simplify(query);
  return wanted ? list.find(({ key, name }) => [key, simplify(name)].includes(wanted)) : undefined;
}

function homePage(client, prefix, list) {
  return new EmbedBuilder()
    .setTitle("📬 What can I help you with?")
    .setColor(COLOR)
    .setDescription(
      [
        "Pick a category in the menu below to see its commands.",
        `For one command, use \`${withPrefix(prefix, "help ban")}\` or \`/help command:play\`.`,
        "",
        "**Popular**",
        "`/play` plays a song, a playlist, an audio file or a radio station",
        "`/startgiveaway` starts a giveaway",
        `\`${withPrefix(prefix, "level")}\` shows your level`,
        "`/setwelcome` greets new members",
      ].join("\n")
    )
    .addFields(list.map(({ name, emoji, about, commands }) => ({ name: `${emoji} ${name} (${commands.length})`, value: about || "More commands", inline: true })))
    .setFooter({ text: "Some features need the Administrator permission for the bot." })
    .setImage("attachment://banner.png");
}

function commandLine(prefix, { name, description, text, slash, app }) {
  if (app) return `**${name}** Right-click a ${app.type === ApplicationCommandType.User ? "member" : "message"} and choose Apps`;
  const ways = [text && `\`${withPrefix(prefix, name)}\``, slash && `\`/${name}\``].filter(Boolean).join(" or ");
  return `${ways} ${truncate(sentence(description), 100)}`;
}

function categoryPages(prefix, { name, emoji, commands }) {
  const parts = chunk(commands, PAGE_SIZE);
  return parts.map((part, index) =>
    new EmbedBuilder()
      .setTitle(`${emoji} ${name}`)
      .setColor(COLOR)
      .setDescription(part.map((command) => commandLine(prefix, command)).join("\n"))
      .setFooter({ text: `${commands.length} commands${parts.length > 1 ? `, page ${index + 1} of ${parts.length}` : ""}` })
  );
}

/** Usage texts are written as "<@user>" or, in some commands, as "<prefix> ban <@user>". */
function usageOf(prefix, command) {
  const usage = command.usage ?? "";
  if (usage.includes("<prefix>")) return usage.replace(/<prefix> (\S+)/g, (_, name) => withPrefix(prefix, name));
  return `${withPrefix(prefix, command.name)} ${usage}`.trim();
}

function describeOption({ name, description, type, required, options }) {
  const isGroup = [ApplicationCommandOptionType.Subcommand, ApplicationCommandOptionType.SubcommandGroup].includes(type);
  const inner = isGroup && options?.length ? ` (${options.map((option) => option.name).join(", ")})` : "";
  return `\`${name}\`${inner} ${description}${required ? " *(needed)*" : ""}`;
}

function commandPage(prefix, { name, description, category, text, slash }) {
  const permission = [text?.permission ?? slash?.permission ?? slash?.permissions ?? []].flat();
  const embed = new EmbedBuilder()
    .setTitle(`${CATEGORIES[category]?.emoji ?? "📁"} ${name}`)
    .setColor(COLOR)
    .setDescription(sentence(description));
  if (text) embed.addFields({ name: "How to use it", value: usageOf(prefix, text).split(", or ").map((usage) => `\`${usage}\``).join("\n") });
  if (slash) {
    const options = (slash.options ?? []).map(describeOption).join("\n");
    embed.addFields({ name: text ? "As a slash command" : "How to use it", value: truncate(`\`/${name}\`${options ? `\n${options}` : ""}`, 1024) });
  }
  return embed
    .addFields({ name: "Who can use it", value: permission.length ? `Members with ${permission.map((flag) => `\`${flag.replace(/(?<=[a-z])(?=[A-Z])/g, " ")}\``).join(", ")}` : "Everyone" })
    .setFooter(/[<[]/.test(text?.usage?.replaceAll("<prefix>", "") ?? "") ? { text: "<needed>  [optional]" } : null);
}

function findCommand(client, userId, query) {
  const wanted = query.toLowerCase().replace(/^\//, "");
  const commands = listCommands(client, userId).filter(({ app }) => !app);
  return commands.find(({ name }) => name.toLowerCase() === wanted);
}

/**
 * Answers a help command.
 * @param {{ client: any, member: any, prefix: string, query?: string, send: (payload: object) => Promise<any> }} options
 */
async function sendHelp({ client, member, prefix, query = "", send }) {
  const list = groups(client, member.id);
  let group = query ? findGroup(list, query) : undefined;

  if (query && !group) {
    const command = findCommand(client, member.id, query);
    if (command) return send({ embeds: [commandPage(prefix, command)] });
    const matches = suggest(client, member, prefix, query.replace(/^\//, "").split(/\s+/));
    return send({
      embeds: [
        new EmbedBuilder()
          .setTitle("I don't know that command")
          .setColor("#FF0000")
          .setDescription(`${matches.length ? `Did you mean ${matches.join(" or ")}?\n` : ""}Use \`${withPrefix(prefix, "help")}\` to see all commands.`),
      ],
    });
  }

  let page = 0;
  const render = (disabled = false) => {
    const pages = group ? categoryPages(prefix, group) : [homePage(client, prefix, list)];
    const menu = new StringSelectMenuBuilder()
      .setCustomId("help:category")
      .setPlaceholder("Choose a category")
      .setDisabled(disabled)
      .addOptions(
        list.map(({ key, name, emoji, about }) => ({ label: name, value: key, emoji, default: key === group?.key, ...(about ? { description: about } : {}) }))
      );
    const components = [new ActionRowBuilder().addComponents(menu)];
    if (group) {
      const button = (id, label, off) =>
        new ButtonBuilder().setCustomId(`help:${id}`).setLabel(label).setStyle(ButtonStyle.Secondary).setDisabled(disabled || off);
      components.push(
        new ActionRowBuilder().addComponents(
          button("home", "Home", false),
          ...(pages.length > 1 ? [button("previous", "Previous", page === 0), button("next", "Next", page === pages.length - 1)] : [])
        )
      );
    }
    return { embeds: [pages[page]], components };
  };
  const banner = () => (group ? [] : [{ attachment: asset("bot_long_banner.png"), name: "banner.png" }]);

  const message = await send({ ...render(), files: banner() });
  const collector = message.createMessageComponentCollector({ filter: (i) => i.customId.startsWith("help:"), idle: IDLE_TIME });
  collector.on("collect", async (i) => {
    try {
      if (i.user.id !== member.id) {
        await i.reply({ content: "This menu belongs to someone else. Use `/help` to open your own.", flags: MessageFlags.Ephemeral });
        return;
      }
      const action = i.customId.slice(5);
      if (action === "next") page++;
      else if (action === "previous") page--;
      else {
        page = 0;
        group = action === "category" ? list.find(({ key }) => key === i.values[0]) : undefined;
      }
      await i.update({ ...render(), files: banner(), attachments: [] });
    } catch (error) {
      console.error("Help menu failed:", error.message);
    }
  });
  collector.on("end", () => message.edit({ components: render(true).components }).catch(() => {}));
  return message;
}

module.exports = { sendHelp, groups, commandPage, findCommand, usageOf };
