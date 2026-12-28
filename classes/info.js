// Embeds about members, roles and servers, shared by the prefix and slash commands.
const { ChannelType, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { truncate } = require("./util");

const BADGES = {
  Staff: "Discord Employee",
  Partner: "Discord Partner",
  BugHunterLevel1: "Bug Hunter (Level 1)",
  BugHunterLevel2: "Bug Hunter (Level 2)",
  Hypesquad: "HypeSquad Events",
  HypeSquadOnlineHouse1: "House of Bravery",
  HypeSquadOnlineHouse2: "House of Brilliance",
  HypeSquadOnlineHouse3: "House of Balance",
  PremiumEarlySupporter: "Early Supporter",
  TeamPseudoUser: "Team User",
  VerifiedBot: "Verified Bot",
  VerifiedDeveloper: "Early Verified Bot Developer",
  CertifiedModerator: "Moderator Programs Alumni",
  ActiveDeveloper: "Active Developer",
};
const STATUS = {
  online: ":green_circle: `Online`", idle: ":orange_circle: `Idle`", dnd: ":red_circle: `Do Not Disturb`", offline: ":black_circle: `Offline`",
};
const KEY_PERMISSIONS = [
  "Administrator", "ManageGuild", "ManageRoles", "ManageChannels", "KickMembers", "BanMembers",
  "ManageNicknames", "ManageGuildExpressions", "ManageWebhooks", "ManageMessages", "MentionEveryone",
];

/** "ManageGuildExpressions" -> "Manage Guild Expressions" */
const permissionName = (key) => key.replace(/([a-z])([A-Z])/g, "$1 $2");
/** discord.js keeps a few old names next to the new ones; every permission is listed once. */
const PERMISSIONS = Object.keys(PermissionFlagsBits).filter(
  (key, i, keys) => keys.findIndex((other) => PermissionFlagsBits[other] === PermissionFlagsBits[key]) === i
);

const date = (timestamp, style = "R") => (timestamp ? `<t:${Math.floor(timestamp / 1000)}:${style}>` : "Unknown");
const yesNo = (value) => (value ? "`Yes`" : "`No`");
const inline = (fields) => Object.entries(fields).map(([name, value]) => ({ name, value: String(value), inline: true }));

const badges = (user) => user.flags?.toArray().map((flag) => BADGES[flag] ?? permissionName(flag)) ?? [];

/** Joins as many entries as fit into an embed field. */
function joinFitting(entries, max = 1000, separator = " ") {
  let text = "";
  for (const [i, entry] of entries.entries()) {
    if (text.length + entry.length + separator.length > max - 15) return `${text}${separator}${entries.length - i} more...`;
    text += (text ? separator : "") + entry;
  }
  return text || "None";
}

const roleList = (member) =>
  [...member.roles.cache.values()].filter((role) => role.id !== member.guild.id).sort((a, b) => b.position - a.position).map(String);

async function memberEmbed(member) {
  const user = await member.user.fetch(); // the banner is only part of a full profile
  const { presence, roles } = member;
  const devices = Object.keys(presence?.clientStatus ?? {}).map((name) => name[0].toUpperCase() + name.slice(1));
  const activities = (presence?.activities ?? []).map((activity) => [activity.name, activity.details, activity.state].filter(Boolean).join(" - "));
  const permissions = KEY_PERMISSIONS.filter((key) => member.permissions.has(PermissionFlagsBits[key])).map((key) => `\`${permissionName(key)}\``);
  const embed = new EmbedBuilder()
    .setAuthor({ name: `Information about: ${user.tag}`, iconURL: user.displayAvatarURL() })
    .setThumbnail(user.displayAvatarURL({ size: 512 }))
    .setColor(member.displayColor || user.accentColor || "Random")
    .setImage(user.bannerURL({ size: 1024 }) ?? null)
    .addFields(
      ...inline({
        "Username:": `\`${user.tag}\``,
        "ID:": `\`${user.id}\``,
        "Nickname:": `\`${member.nickname ?? "None"}\``,
        "Avatar:": `[Link to avatar](${user.displayAvatarURL({ size: 4096 })})`,
        "Registered Date:": `${date(user.createdTimestamp, "f")} (${date(user.createdTimestamp)})`,
        "Date Joined Server:": `${date(member.joinedTimestamp, "f")} (${date(member.joinedTimestamp)})`,
        "Status:": STATUS[presence?.status ?? "offline"] ?? STATUS.offline,
        "Badges:": joinFitting(badges(user), 1000, ", "),
        "User:": user.bot ? "Bot" : "User",
        "Devices:": devices.join(", ") || "None",
        "Highest Role:": roles.highest.id === member.guild.id ? "None" : roles.highest,
      }),
      { name: "Activity:", value: truncate(activities.join("\n") || "Not Currently in an Activity.", 1024) },
      { name: `${roles.cache.size - 1} Roles:`, value: joinFitting(roleList(member)) },
      { name: "Key Permissions:", value: joinFitting(permissions, 1000, ", ") }
    )
    .setTimestamp();
  if (member.isCommunicationDisabled()) {
    embed.addFields({ name: "Timeout Left:", value: date(member.communicationDisabledUntilTimestamp) });
  }
  return embed;
}

function roleEmbed(role) {
  const { guild } = role;
  return new EmbedBuilder()
    .setTitle("Role Info")
    .setThumbnail(guild.iconURL({ size: 1024 }))
    .setColor(role.colors?.primaryColor || null)
    .addFields(
      ...inline({
        Name: role,
        ID: `\`${role.id}\``,
        Position: `\`${guild.roles.cache.size - role.position}\`/\`${guild.roles.cache.size}\``,
        Mentionable: yesNo(role.mentionable),
        "Bot Role": yesNo(role.managed),
        Visible: yesNo(role.hoist),
        Color: `\`${role.hexColor.toUpperCase()}\``,
        "Creation Date": date(role.createdTimestamp, "D"),
      })
    )
    .setDescription(
      `**Permissions**\n\`\`\`diff\n${PERMISSIONS.map((key) => `${role.permissions.has(PermissionFlagsBits[key], false) ? "✅" : "❌"} ${permissionName(key)}`).join("\n")}\n\`\`\``
    )
    .setTimestamp();
}

/** Member lists are only complete after they were asked for once. */
async function countMembers(guild) {
  const members = guild.members.cache.size >= guild.memberCount ? guild.members.cache : await guild.members.fetch().catch(() => guild.members.cache);
  const bots = members.filter((member) => member.user.bot).size;
  return { bots, humans: guild.memberCount - bots, boosters: members.filter((member) => member.premiumSinceTimestamp).size };
}

async function serverEmbed(guild) {
  const { channels, emojis, stickers, roles } = guild;
  const { bots, humans, boosters } = await countMembers(guild);
  const count = (...types) => channels.cache.filter((channel) => types.includes(channel.type)).size;
  const animated = emojis.cache.filter((emoji) => emoji.animated).size;
  return new EmbedBuilder()
    .setColor("Purple")
    .setAuthor({ name: `${guild.name} Info`, iconURL: guild.iconURL() ?? undefined })
    .setThumbnail(guild.iconURL())
    .addFields(
      {
        name: "GENERAL",
        value: [
          `Name: ${guild.name}`, `ID: ${guild.id}`, `Created: ${date(guild.createdTimestamp)}`, `Owner: <@${guild.ownerId}>`,
          `Description: ${guild.description ?? "No Description"}`,
        ].join("\n"),
      },
      { name: ":man_standing: | USERS", value: [`- Members: ${humans}`, `- Bots: ${bots}`, `Total: ${guild.memberCount}`].join("\n"), inline: true },
      {
        name: ":books: | CHANNELS",
        value: [
          `- Text: ${count(ChannelType.GuildText)}`,
          `- Voice: ${count(ChannelType.GuildVoice)}`,
          `- Threads: ${count(ChannelType.PublicThread, ChannelType.PrivateThread, ChannelType.AnnouncementThread)}`,
          `- Categories: ${count(ChannelType.GuildCategory)}`,
          `- Stages: ${count(ChannelType.GuildStageVoice)}`,
          `- News: ${count(ChannelType.GuildAnnouncement)}`,
          `Total: ${channels.cache.size}`,
        ].join("\n"),
        inline: true,
      },
      {
        name: ":smile: | EMOJIS & STICKERS",
        value: [`- Animated: ${animated}`, `- Static: ${emojis.cache.size - animated}`, `- Stickers: ${stickers.cache.size}`].join("\n"),
        inline: true,
      },
      {
        name: ":sparkles: | NITRO STATISTICS",
        value: [`- Tier: ${guild.premiumTier}`, `- Nitro Boosts: ${guild.premiumSubscriptionCount ?? 0}`, `- Boosters: ${boosters}`].join("\n"),
        inline: true,
      },
      { name: "Emojis:", value: joinFitting(emojis.cache.map(String)) },
      {
        name: `${roles.cache.size - 1} Roles:`,
        value: joinFitting([...roles.cache.values()].filter((role) => role.id !== guild.id).sort((a, b) => b.position - a.position).map(String)),
      }
    )
    .setFooter({ text: "Last Checked:" })
    .setTimestamp();
}

module.exports = { countMembers, memberEmbed, permissionName, PERMISSIONS, roleEmbed, serverEmbed };
