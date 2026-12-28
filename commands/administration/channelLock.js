module.exports = {
  name: "channellock",
  description: "Locks Down Channels",
  usage: "[#channel]",
  permission: "ManageChannels",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first() ?? message.channel;
    if (channel.guildId !== message.guild.id || channel.isThread()) return message.channel.send("Please provide a valid channel");
    await channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
    await message.channel.send(`${channel} has been locked`);
  },
};
