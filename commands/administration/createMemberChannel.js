const { ChannelType, PermissionFlagsBits } = require("discord.js");
const Schema = require("../../schemas/member-count");

module.exports = {
  name: "createmember",
  description: "creates a member count channel",
  permission: "Administrator",
  async execute(message, args, client) {
    const { guild } = message;
    const channel = await guild.channels.create({
      name: `Members: ${guild.memberCount}`,
      type: ChannelType.GuildVoice,
      permissionOverwrites: [
        { id: guild.id, deny: [PermissionFlagsBits.Connect] },
        { id: client.user.id, allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ManageChannels] },
      ],
    });
    await Schema.updateOne({ Guild: guild.id }, { $set: { Channel: channel.id, Member: String(guild.memberCount) } }, { upsert: true });
    await message.channel.send(`${channel} now shows the number of members. It is updated every 15 minutes.`);
  },
};
