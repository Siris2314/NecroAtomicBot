const { confirm } = require("../../classes/moderation");

module.exports = {
  name: "channeldelete",
  description: "Deletes a new channel",
  usage: "#channel",
  permission: "ManageChannels",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first();
    if (!channel) return message.channel.send("Please specify a channel name");
    if (channel.guildId !== message.guild.id) return message.channel.send("That channel is in another server");
    const { confirmed } = await confirm(message, `Delete ${channel} with all its messages?`);
    if (!confirmed) return undefined;
    await channel.delete();
    await message.author.send(`Channel #${channel.name} has been deleted`).catch(() => {});
  },
};
