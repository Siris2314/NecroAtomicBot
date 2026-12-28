const { EmbedBuilder, Events, PermissionFlagsBits } = require("discord.js");
const mongoose = require("mongoose");
const moment = require("moment");
const Afk = require("../schemas/afk");
const AntiInvite = require("../schemas/anti-invite");
const AntiScam = require("../schemas/antiscam");
const AntiSpam = require("../schemas/antispam");
const Blacklist = require("../schemas/blacklist-server");
const Chatbot = require("../schemas/chatbot-channel");
const Counting = require("../schemas/count");
const GhostPing = require("../schemas/ghostping");
const Guild = require("../schemas/Guild");
const Nsfw = require("../schemas/nsfw");
const unsafeLinks = new Set(require("../unsafe.json").map((link) => link.replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase()));
const ai = require("../classes/ai");
const antispam = require("../classes/antispam");
const Levels = require("../classes/levels");
const { mute } = require("../classes/mutes");
const { isNSFW } = require("../classes/nsfw");
const { pings } = require("../classes/pings");
const { suggest } = require("../classes/suggest");
const { truncate } = require("../classes/util");

const DEFAULT_PREFIX = process.env.prefix || "!necro";
const PING_TIME = 50_000;
const HINT_PAUSE = 3_000;
const remove = (message) => message.delete().then(() => true, () => false);

/** Lets members use custom emojis of every server the bot is in: ":name:" is sent again through a webhook. */
async function replaceEmojis(client, message) {
  if (!/^:.+:$/s.test(message.content)) return false;
  let replaced = false;
  const content = message.content.replace(/(?<!<a?):(\w{2,32}):(?!\d)/g, (text, name) => {
    const emoji = client.emojis.cache.find((candidate) => candidate.name === name);
    if (emoji) replaced = true;
    return emoji ? emoji.toString() : text;
  });
  const channel = message.channel.isThread() ? message.channel.parent : message.channel;
  if (!replaced || !channel?.permissionsFor(client.user)?.has([PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.ManageMessages])) return false;

  const webhooks = await channel.fetchWebhooks();
  const webhook =
    webhooks.find((hook) => hook.owner?.id === client.user.id && hook.token) ??
    (await channel.createWebhook({ name: "NQN", avatar: client.user.displayAvatarURL() }));
  await webhook.send({
    content: truncate(content, 2000),
    username: message.member.displayName,
    avatarURL: message.author.displayAvatarURL(),
    threadId: message.channel.isThread() ? message.channel.id : undefined,
    allowedMentions: { parse: [] },
  });
  await remove(message);
  return true;
}

async function filterWords(client, message) {
  const filter = client.filters.get(message.guild.id);
  if (!filter?.length || !message.content) return false;
  const text = message.content.toLowerCase();
  const words = new Set(text.split(/[^\p{L}\p{N}]+/u));
  // Entries with spaces or symbols are looked for anywhere in the text.
  const used = filter.filter((word) => (/^[\p{L}\p{N}]+$/u.test(word) ? words.has(word) : text.includes(word)));
  if (!used.length) return false;

  await remove(message);
  const log = message.guild.channels.cache.get(client.filtersLog.get(message.guild.id));
  await log?.send({
    embeds: [
      new EmbedBuilder()
        .setColor("Red")
        .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
        .setDescription(truncate(`Used ${used.length} blacklisted word(s) in ${message.channel}:\n\`${used.join(", ")}\``, 4000)),
    ],
  });
  return true;
}

async function punishScammer(message, punishment) {
  const { member, guild, author } = message;
  const reason = "Sending Scam Links";
  const tell = (title) => author.send({ embeds: [new EmbedBuilder().setTitle(title).setDescription(reason)] }).catch(() => {});
  if (punishment === "mute") {
    if (await mute(member)) await message.channel.send(`${member.displayName} has been muted.`);
  } else if (punishment === "warn") {
    await tell("You Have Been Warned");
  } else if (punishment === "ban" && member.bannable) {
    await tell(`You Have Been Banned from ${guild.name}`);
    await member.ban({ reason });
  } else if (punishment === "kick" && member.kickable) {
    await tell(`You Have Been Kicked from ${guild.name}`);
    await member.kick(reason);
  }
}

async function blockScams(message, settings) {
  const links = message.content.toLowerCase().match(/(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:\/[^\s<>]*)?/g) ?? [];
  const isUnsafe = links.some((link) => {
    const address = link.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const domain = address.split("/")[0].replace(/^www\./, "");
    return unsafeLinks.has(address) || unsafeLinks.has(domain);
  });
  if (!isUnsafe) return false;
  await remove(message);
  await message.channel.send(`Scam link sent by ${message.author.username}`);
  await punishScammer(message, settings.Punishment);
  return true;
}

async function blockInvites(message) {
  const codes = [...message.content.matchAll(/(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)/gi)].map(([, code]) => code);
  if (!codes.length) return false;
  const own = await message.guild.invites.fetch();
  if (codes.every((code) => own.has(code) || code === message.guild.vanityURLCode)) return false;
  await remove(message);
  await message.channel.send("Please do not send links to other servers");
  return true;
}

/** The counting game: numbers go up by one, and nobody counts twice in a row. */
async function count(message, settings) {
  if (message.channel.id !== settings.Channel) return false;
  const isNext = /^\d+$/.test(message.content.trim()) && Number(message.content) === settings.Count + 1;
  if (isNext && message.author.id !== settings.UserID) {
    // The old number is part of the condition, so two fast messages cannot both count.
    const { modifiedCount } = await Counting.updateOne(
      { _id: settings._id, Count: settings.Count },
      { $set: { Count: settings.Count + 1, UserID: message.author.id } }
    );
    if (modifiedCount) {
      await message.react("✅");
      return true;
    }
  }
  await remove(message);
  return true;
}

function rememberPing(message) {
  const mentioned = message.mentions.members?.filter((member) => member.id !== message.author.id && !member.user.bot);
  if (!mentioned?.size) return;
  pings.add(message.id);
  setTimeout(() => pings.delete(message.id), PING_TIME);
}

async function blockNSFW(message) {
  const pictures = message.attachments.filter((file) => /^image\/(png|jpe?g|webp|gif)/.test(file.contentType ?? "") && file.size < 10_000_000);
  for (const picture of pictures.values()) {
    if (!(await isNSFW(picture.url))) continue;
    await remove(message);
    await message.channel.send("Please do not send NSFW content");
    return true;
  }
  return false;
}

async function chat(client, message, prefix) {
  if (message.content.toLowerCase().startsWith(prefix.toLowerCase())) return false;
  if (!ai.enabled()) {
    await message.reply("The chatbot needs a Hugging Face key. The bot owner can add it as `hf` in the settings file.");
    return true;
  }
  await message.channel.sendTyping();
  try {
    const picture = message.attachments.find((file) => file.contentType?.startsWith("image/"))?.url;
    const drawing = message.content.match(/^draw\s+(.+)/is)?.[1];
    if (picture && !message.content) {
      await message.reply(truncate(await ai.describe(picture), 2000));
    } else if (drawing) {
      await message.reply({ files: [{ attachment: await ai.draw(drawing), name: "drawing.png" }] });
    } else if (message.content) {
      const previous = [...(await message.channel.messages.fetch({ limit: 8, before: message.id })).values()].reverse();
      const messages = previous
        .filter((old) => old.content && (old.author.id === client.user.id || !old.author.bot))
        .map((old) => ({ role: old.author.id === client.user.id ? "assistant" : "user", content: truncate(old.cleanContent, 500) }));
      const answer = await ai.chat([
        { role: "system", content: `You are ${client.user.username}, a friendly Discord bot. Answer in a few short sentences.` },
        ...messages,
        { role: "user", content: truncate(message.cleanContent, 1500) },
      ]);
      await message.reply({ content: truncate(answer, 2000), allowedMentions: { parse: [] } });
    }
  } catch (error) {
    console.error("Chatbot:", error.message, error.body?.slice(0, 200) ?? "");
    await message.channel.send("Model time out");
  }
  return true;
}

async function handleAfk(message) {
  const mentioned = [...(message.mentions.members?.keys() ?? [])];
  const entries = await Afk.find({ Guild: message.guild.id, Member: { $in: [message.author.id, ...mentioned] } });
  for (const entry of entries) {
    const footer = { text: message.author.tag, iconURL: message.author.displayAvatarURL() };
    const embed = new EmbedBuilder().setFooter(footer).setTimestamp();
    if (entry.Member === message.author.id) {
      await entry.deleteOne();
      embed.setTitle("Afk Removed").setDescription(`${message.author.tag} afk has been removed`);
    } else {
      const member = message.mentions.members.get(entry.Member);
      embed.setTitle(`${member.user.tag} is Afk`).setDescription(truncate(`${entry.Content} - ${moment(Number(entry.TimeAgo)).fromNow()}`, 4000));
    }
    await message.channel.send({ embeds: [embed] });
  }
}

async function getPrefix(guild) {
  let data = await Guild.findOne({ guildID: guild.id }).lean();
  data ??= await Guild.create({
    _id: new mongoose.Types.ObjectId(), guildID: guild.id, guildName: guild.name, prefix: DEFAULT_PREFIX,
  });
  return data.prefix || DEFAULT_PREFIX;
}

function greet(client, message, prefix) {
  return client.embed(message, {
    title: `Greetings ${message.author.username}`,
    description: `Your prefix in this server is **${prefix}**\n\n To get started you can do **${prefix} help**\n\n To use slash commands, simply type in /help`,
    color: "Blue",
    thumbnail: { url: client.user.displayAvatarURL() },
    footer: { text: message.author.username, iconURL: message.author.displayAvatarURL() },
    timestamp: Date.now(),
  });
}

const lastHint = new Map(); // user id -> time, so that nobody can make the bot flood a channel

async function unknownCommand(client, message, prefix, text, words) {
  // A prefix such as "!" is shared with other bots, so without a similar command the bot stays silent there.
  const isWord = /[\p{L}\p{N}]$/u.test(prefix);
  if (isWord && text && !/^\s/.test(text)) return; // another word that only starts like the prefix
  const matches = words[0] ? suggest(client, message.member, prefix, words, { strict: !isWord }) : [];
  if (!matches.length && !isWord) return;
  if (Date.now() - (lastHint.get(message.author.id) ?? 0) < HINT_PAUSE) return;
  if (await Blacklist.exists({ Server: message.guild.id })) return;
  if (lastHint.size > 1000) lastHint.clear();
  lastHint.set(message.author.id, Date.now());

  const help = `\`${prefix} help\` shows all commands.`;
  await message.reply(
    matches.length ? `I don't know that command. Did you mean ${matches.join(" or ")}?` : words[0] ? `I don't know that command. ${help}` : help
  );
}

async function runCommand(client, message, prefix) {
  if (!message.content.toLowerCase().startsWith(prefix.toLowerCase())) return;
  const text = message.content.slice(prefix.length);
  const args = text.trim().split(/\s+/);
  const words = [...args];
  const command = client.commands.get(args.shift().toLowerCase());
  if (!command) {
    await unknownCommand(client, message, prefix, text, words);
    return;
  }
  if (await Blacklist.exists({ Server: message.guild.id })) {
    await message.channel.send("Cannot use commands as owner has blacklisted this server");
    return;
  }
  if (command.permission && !message.member.permissions.has(command.permission)) {
    await message.channel.send("Perms Denied");
    return;
  }
  try {
    await command.execute(message, args, client);
  } catch (error) {
    console.error(`Error in ${command.name}:`, error);
    const missing = error.code === 50013 || error.code === 50001;
    await message.reply(missing ? "I am missing a permission for that." : "Something went wrong while running this command.").catch(() => {});
  }
}

/** Runs one feature, so that an error in it does not switch off the ones after it. */
async function attempt(name, task) {
  try {
    return await task();
  } catch (error) {
    console.error(`${name}:`, error.message);
    return false;
  }
}

module.exports = {
  name: Events.MessageCreate,
  async execute(client, message) {
    if (!message.inGuild() || message.author.bot || message.webhookId || !message.member) return;
    const inServer = { Guild: message.guild.id };
    const [prefix, scam, spam, invites, counting, ghosts, nsfw, chatbot] = await Promise.all([
      getPrefix(message.guild),
      AntiScam.findOne(inServer).lean(),
      AntiSpam.findOne(inServer).lean(),
      AntiInvite.findOne({ Server: message.guild.id }).lean(),
      Counting.findOne(inServer).lean(),
      GhostPing.findOne(inServer).lean(),
      Nsfw.findOne({ Server: message.guild.id }).lean(),
      Chatbot.findOne(inServer).lean(),
    ]);

    // Each of these returns true when it has dealt with the message.
    if (await attempt("Word filter", () => filterWords(client, message))) return;
    if (scam && (await attempt("Anti-scam", () => blockScams(message, scam)))) return;
    if (spam && (await attempt("Anti-spam", () => antispam.handle(message, spam)))) return;
    if (invites && (await attempt("Anti-invite", () => blockInvites(message)))) return;
    if (counting && (await attempt("Counting", () => count(message, counting)))) return;
    if (await attempt("Emojis", () => replaceEmojis(client, message))) return;

    await attempt("Levels", () => Levels.appendXp(message.author.id, message.guild.id, 1 + Math.floor(Math.random() * 29)));
    if (ghosts) rememberPing(message);
    await attempt("AFK", () => handleAfk(message));
    if (nsfw && (await attempt("Anti-NSFW", () => blockNSFW(message)))) return;
    if (chatbot?.Channel === message.channel.id && (await attempt("Chatbot", () => chat(client, message, prefix)))) return;

    const isOnlyPing = message.content.trim() === `<@${client.user.id}>` || message.content.trim() === `<@!${client.user.id}>`;
    if (isOnlyPing) await attempt("Greeting", () => greet(client, message, prefix));
    await runCommand(client, message, prefix);
  },
};
