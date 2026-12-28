// Writes what happens in a server to the channel chosen with the "setlog" command.
const { ChannelType, EmbedBuilder, Events } = require("discord.js");
const Schema = require("../schemas/modlogs");
const { formatDuration, truncate } = require("./util");

const typeName = (type) =>
  ({
    [ChannelType.GuildText]: "Text Channel",
    [ChannelType.GuildVoice]: "Voice Channel",
    [ChannelType.GuildAnnouncement]: "News Channel",
    [ChannelType.GuildCategory]: "Category",
    [ChannelType.GuildStageVoice]: "Stage Channel",
    [ChannelType.GuildForum]: "Forum Channel",
    [ChannelType.GuildMedia]: "Media Channel",
  })[type] ?? "No Type";

/** A yaml code block with one "Name: value" line per entry. */
const block = (values) =>
  `\`\`\`yaml\n${Object.entries(values).map(([key, value]) => `${key}: ${truncate(String(value ?? "None").replaceAll("`", "'"), 1500)}`).join("\n")}\n\`\`\``;

const time = (timestamp) => `<t:${Math.floor((timestamp ?? Date.now()) / 1000)}:F>`;

async function log(guild, color, title, description, thumbnail) {
  if (!guild) return;
  const data = await Schema.findOne({ Guild: guild.id }).lean();
  const channel = guild.channels.cache.get(data?.Channel);
  if (!channel) return;
  await channel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(truncate(description, 4096))
        .setThumbnail(thumbnail ?? guild.iconURL())
        .setTimestamp()
        .setFooter({ text: guild.name, iconURL: guild.iconURL() ?? undefined }),
    ],
    allowedMentions: { parse: [] },
  });
}

const isLogChannel = async (message) =>
  Boolean(await Schema.exists({ Guild: message.guildId, Channel: message.channelId }));

const listeners = {
  [Events.ChannelCreate]: (channel) =>
    log(channel.guild, "Green", "Channel Created", block({
      ChannelName: channel.name, ChannelId: channel.id, ChannelType: typeName(channel.type), "Channel Category": channel.parent?.name,
    })),
  [Events.ChannelDelete]: (channel) =>
    log(channel.guild, "Red", "Channel Deleted", block({
      ChannelName: channel.name, ChannelId: channel.id, ChannelType: typeName(channel.type), "Channel Category": channel.parent?.name,
    })),
  [Events.ChannelPinsUpdate]: (channel, date) =>
    log(channel.guild, "Yellow", "Channel Pins Update", block({ ChannelName: channel.name, ChannelId: channel.id, "Pinned At": date })),
  [Events.ChannelUpdate]: async (before, after) => {
    const changes = [["NAME", "name"], ["TYPE", "type"], ["TOPIC", "topic"]].filter(([, key]) => before[key] !== after[key]);
    for (const [label, key] of changes) {
      const show = (channel) => (key === "type" ? typeName(channel.type) : channel[key]);
      await log(after.guild, "Yellow", `Channel Updated - ${label}`, block({
        ChannelName: after.name, ChannelId: after.id, Before: show(before), After: show(after),
      }));
    }
  },
  [Events.UserUpdate]: async (before, after) => {
    if (before.partial || before.username === after.username) return;
    const guilds = after.client.guilds.cache.filter((guild) => guild.members.cache.has(after.id));
    for (const guild of guilds.values()) {
      await log(guild, "Yellow", "Username Updated", block({ "Old Username": before.username, "New Username": after.username, UserId: after.id }));
    }
  },
  [Events.GuildEmojiCreate]: (emoji) =>
    log(emoji.guild, "Green", "EMOJI CREATED", block({ EMOJI: emoji.name, "EMOJI ID": emoji.id, "EMOJI URL": emoji.imageURL() }), emoji.imageURL()),
  [Events.GuildEmojiDelete]: (emoji) =>
    log(emoji.guild, "Red", "EMOJI DELETED", block({ EMOJI: emoji.name, "EMOJI ID": emoji.id, "EMOJI URL": emoji.imageURL() })),
  [Events.GuildEmojiUpdate]: async (before, after) => {
    if (before.name === after.name) return;
    await log(after.guild, "Orange", "EMOJI NAME CHANGED", `__Emoji: ${after}__\n\n**Before**: ${before.name}\n**After**: ${after.name}\nEmoji ID: ${after.id}`);
  },
  [Events.GuildBanAdd]: async (ban) => {
    const { reason } = ban.partial ? await ban.fetch().catch(() => ban) : ban;
    await log(ban.guild, "Red", "USER BANNED", block({ User: ban.user.username, "Banned User ID": ban.user.id, "Reason for Ban": reason ?? "No Reason Given" }));
  },
  [Events.GuildBanRemove]: (ban) =>
    log(ban.guild, "Orange", "USER UNBANNED", block({ User: ban.user.username, "Unbanned User ID": ban.user.id })),
  [Events.GuildMemberAdd]: (member) =>
    log(member.guild, "Green", "Member Joined", block({
      Member: member.user.username, "Member ID": member.id, "Member Type": member.user.bot ? "Bot" : "Guild Member",
    }), member.user.displayAvatarURL()),
  [Events.GuildMemberRemove]: (member) =>
    log(member.guild, "Red", "Member Left", block({
      Member: member.user.username, "Member ID": member.id, "Member Type": member.user.bot ? "Bot" : "Guild Member",
    }), member.user.displayAvatarURL()),
  [Events.MessageDelete]: async (message) => {
    if (!message.guild || !message.author || message.author.bot || (await isLogChannel(message))) return;
    await log(message.guild, "Orange", "MESSAGE DELETED", `**Date:** ${time(message.createdTimestamp)}\n**Channel:** ${message.channel}\n${block({
      Author: message.author.tag,
      "Deleted Message": message.content || "No text",
      "Attachment URL": message.attachments.map((file) => file.proxyURL).join("\n") || "No Images Sent",
    })}`);
  },
  [Events.MessageBulkDelete]: (messages, channel) =>
    log(channel.guild, "Red", `Bulk Delete: ${messages.size} messages`, block({ Channel: channel.name, "Messages Deleted": messages.size })),
  [Events.MessageUpdate]: async (before, after) => {
    if (!after.guild || before.partial || !after.author || after.author.bot || before.content === after.content) return;
    await log(after.guild, "Yellow", "MESSAGE UPDATED",
      `**Author:** ${after.author} - *${after.author.tag}*\n**Date:** ${time(after.createdTimestamp)}\n**Channel:** ${after.channel} [Jump](${after.url})\n${block({
        "Original Message": before.content, "Updated Message": after.content,
      })}`);
  },
  [Events.GuildRoleCreate]: (role) =>
    log(role.guild, "Green", "ROLE CREATED", `ROLE: ${role}\nROLENAME: ${role.name}\nCOLOR: ${role.hexColor}\nPOSITION: ${role.position}`),
  [Events.GuildRoleDelete]: (role) =>
    log(role.guild, "Red", "ROLE DELETED", `ROLENAME: ${role.name}\nROLEID: ${role.id}\nCOLOR: ${role.hexColor}\nPOSITION: ${role.position}`),
  [Events.GuildRoleUpdate]: async (before, after) => {
    if (before.name !== after.name) {
      await log(after.guild, "Orange", "ROLE NAME CHANGED", `__ROLE: ${after}__\n\n**Before:** \`${before.name}\`\n**After:** \`${after.name}\`\n**Role ID:** \`${after.id}\``);
    }
    if (before.hexColor !== after.hexColor) {
      await log(after.guild, "Orange", "ROLE COLOR CHANGED", `__ROLE: ${after}__\n\n**Before:** \`${before.hexColor}\`\n**After:** \`${after.hexColor}\`\n**Role ID:** \`${after.id}\``);
    }
    if (before.permissions.bitfield !== after.permissions.bitfield) {
      const added = before.permissions.missing(after.permissions).join(", ") || "None";
      const removed = after.permissions.missing(before.permissions).join(", ") || "None";
      await log(after.guild, "Red", "ROLE PERMS CHANGED", `__ROLE: ${after}__\n**Added:** ${added}\n**Removed:** ${removed}\n**Role ID:** \`${after.id}\``);
    }
  },
  [Events.VoiceStateUpdate]: async (before, after) => {
    if (before.channelId === after.channelId) return;
    const member = after.member ?? before.member;
    if (!before.channelId) await log(after.guild, "Blue", "Member connected to VC", `${member} has connected to ${after.channel}`);
    else if (!after.channelId) await log(after.guild, "Red", "Member disconnected from VC", `${member} has disconnected from ${before.channel ?? "a deleted channel"}`);
    else await log(after.guild, "Blue", "Member has switched voice channels", `${member} switched from ${before.channel} => ${after.channel}`);
  },
  [Events.GuildUpdate]: async (before, after) => {
    const difference = after.premiumSubscriptionCount - before.premiumSubscriptionCount;
    if (difference > 0) await log(after, "Blue", "Server Boosts Increase", `Your boosts have increased by ${difference} boosts`);
    if (difference < 0) await log(after, "Red", "Server Boosts Decrease", `Your boosts have decreased by ${-difference} boosts`);
  },
  [Events.GuildStickerCreate]: (sticker) =>
    log(sticker.guild, "Blue", "New Sticker Created", `Sticker ID: ${sticker.id}\nSticker Name: ${sticker.name}`, sticker.url),
  [Events.ThreadCreate]: async (thread, isNew) => {
    if (!isNew) return;
    await log(thread.guild, "Blue", "New Thread Created", `**Thread:** ${thread}\n**Creator:** <@${thread.ownerId}>\n${block({
      "Thread Name": thread.name, "Thread Channel": thread.parent?.name,
      "Duration for Inactivity": `${thread.autoArchiveDuration / 60} hours`, Locked: thread.locked ? "Yes" : "No",
    })}`);
  },
  [Events.ThreadDelete]: (thread) =>
    log(thread.guild, "Red", "Thread Deleted", `**Creator:** <@${thread.ownerId}>\n${block({
      "Thread Name": thread.name, "Thread Channel": thread.parent?.name,
      "Time the thread was up for": formatDuration(Date.now() - (thread.createdTimestamp ?? Date.now())),
    })}`),
  [Events.InviteCreate]: (invite) =>
    log(invite.guild, "Blue", "Server Invite Created", block({
      "Invite Channel": invite.channel?.name, "Invite URL": invite.url,
      "Invite Duration": invite.maxAge ? formatDuration(invite.maxAge * 1000) : "Forever", "Max Invite Uses": invite.maxUses || "No limit",
    })),
};

module.exports = (client) => {
  for (const [event, listener] of Object.entries(listeners)) {
    client.on(event, async (...args) => {
      try {
        await listener(...args);
      } catch (error) {
        console.error(`Could not log ${event}:`, error.message);
      }
    });
  }
};
