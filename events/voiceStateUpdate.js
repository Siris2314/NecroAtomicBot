const { ChannelType, Events, PermissionFlagsBits } = require("discord.js");
const JoinToCreate = require("../schemas/jointocreatevc");
const VoiceLevels = require("../classes/voicelevels");

async function joinToCreate(client, oldState, newState) {
  if (oldState.channelId && client.voicetemp.has(oldState.channelId) && !oldState.channel?.members.size) {
    client.voicetemp.delete(oldState.channelId);
    await oldState.channel?.delete();
  }

  if (!newState.channelId || newState.channelId === oldState.channelId) return;
  const data = await JoinToCreate.findOne({ guildId: newState.guild.id }).lean();
  if (data?.channelId !== newState.channelId) return;
  const { member, guild } = newState;
  const channel = await guild.channels.create({
    name: `${member.user.username}'s Voice Channel`,
    type: ChannelType.GuildVoice,
    parent: newState.channel.parentId,
    permissionOverwrites: [
      ...newState.channel.permissionOverwrites.cache.values(),
      { id: member.id, allow: [PermissionFlagsBits.ManageChannels] },
    ],
  });
  client.voicetemp.set(channel.id, member.id);
  try {
    await member.voice.setChannel(channel);
  } catch {
    client.voicetemp.delete(channel.id); // left before the channel was ready
    await channel.delete();
  }
}

module.exports = {
  name: Events.VoiceStateUpdate,
  async execute(client, oldState, newState) {
    client.player.handleVoiceState(oldState, newState);
    await Promise.all([VoiceLevels.track(oldState, newState), joinToCreate(client, oldState, newState)]);
  },
};
