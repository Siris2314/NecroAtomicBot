module.exports = {
  name: "channelcreate",
  description: "creates a new channel",
  permission: "ManageChannels",
  async execute(message, args, client) {
    const name = args.join(" ");
    if (!name) return message.channel.send("Please specify a channel name");
    const channel = await message.guild.channels.create({ name: name.slice(0, 100) });
    await message.channel.send(`Click ${channel} to access the newly created channel`);
  },
};
