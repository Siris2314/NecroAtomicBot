const { ChannelType } = require("discord.js");
const Muted = require("../schemas/mute");
const MuteRole = require("../schemas/muterole");
const Timer = require("../schemas/timer");

/** The role set with /setmuterole, or a role called "muted". */
async function findMuteRole(guild) {
  const data = await MuteRole.findOne({ Guild: guild.id }).lean();
  return (
    guild.roles.cache.get(data?.Role) ?? guild.roles.cache.find((role) => role.name.toLowerCase() === "muted") ?? null
  );
}

/** Like findMuteRole, but creates the role when the server has none. */
async function ensureMuteRole(guild) {
  const existing = await findMuteRole(guild);
  if (existing) return existing;
  const role = await guild.roles.create({ name: "muted", permissions: [], reason: "Role for muted members" });
  const channels = guild.channels.cache.filter((channel) =>
    [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildVoice, ChannelType.GuildForum].includes(channel.type)
  );
  await Promise.allSettled(
    channels.map((channel) =>
      channel.permissionOverwrites.edit(role, {
        SendMessages: false, SendMessagesInThreads: false, AddReactions: false, Speak: false,
      })
    )
  );
  return role;
}

async function setTimer(member, channelId, action, milliseconds) {
  const key = { Guild: member.guild.id, User: member.id, Action: action };
  await Timer.updateOne(key, { $set: { Channel: channelId, EndsAt: Date.now() + milliseconds } }, { upsert: true });
}

/**
 * Gives the muted role.
 * @param {{ channelId?: string, duration?: number }} [options] duration in milliseconds, forever when empty
 * @returns {Promise<boolean>} false when the member was already muted
 */
async function mute(member, { channelId, duration } = {}) {
  const role = await ensureMuteRole(member.guild);
  if (member.roles.cache.has(role.id)) return false;
  await member.roles.add(role);
  await Muted.updateOne({ Guild: member.guild.id }, { $addToSet: { Users: member.id } }, { upsert: true });
  if (duration) await setTimer(member, channelId, "unmute", duration);
  return true;
}

/** @returns {Promise<boolean>} false when the member was not muted */
async function unmute(guild, userId) {
  const role = await findMuteRole(guild);
  const member = await guild.members.fetch(userId).catch(() => null);
  const hadRole = Boolean(role && member?.roles.cache.has(role.id));
  if (hadRole) await member.roles.remove(role);
  await Timer.deleteMany({ Guild: guild.id, User: userId, Action: "unmute" });
  const { modifiedCount } = await Muted.updateOne({ Guild: guild.id }, { $pull: { Users: userId } });
  return hadRole || modifiedCount > 0;
}

/** Ends the mutes and bans whose time is over. */
async function runTimers(client) {
  for (const timer of await Timer.find({ EndsAt: { $lte: Date.now() } })) {
    const guild = client.guilds.cache.get(timer.Guild);
    if (guild && !guild.available) continue; // Discord outage: try again later
    await timer.deleteOne();
    if (!guild) continue;
    try {
      const user = await client.users.fetch(timer.User);
      if (timer.Action === "unmute") await unmute(guild, timer.User);
      if (timer.Action === "unban") await guild.bans.remove(timer.User, "Temporary ban is over");
      const done = timer.Action === "unmute" ? "unmuted" : "unbanned";
      await guild.channels.cache.get(timer.Channel)?.send(`${user.username} is now ${done}`);
    } catch (error) {
      console.error(`Could not ${timer.Action} ${timer.User}:`, error.message);
    }
  }
}

module.exports = { findMuteRole, mute, unmute, setTimer, runTimers };
