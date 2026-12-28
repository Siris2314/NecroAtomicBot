const Schema = require("../../schemas/starboard");

module.exports = {
  name: "set-starboard",
  description: "Sets a starboard channel",
  usage: "#channel",
  permission: "Administrator",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first();
    if (!channel) return message.channel.send("Please mention a channel");
    await Schema.updateOne({ Guild: message.guild.id }, { $set: { Channel: channel.id } }, { upsert: true });
    await message.channel.send(`Saved starboard channel to ${channel}`);
  },
};
