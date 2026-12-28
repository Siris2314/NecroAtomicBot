const Schema = require("../../schemas/welcomeChannel");

module.exports = {
  name: "setwelcome",
  description: "sets a welcome channel",
  usage: "#channel",
  permission: "Administrator",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first();
    if (!channel) return message.channel.send("Please mention a channel");
    await Schema.updateOne({ Guild: message.guild.id }, { $set: { Channel: channel.id } }, { upsert: true });
    await message.channel.send(`${channel} has been set as the welcome channel`);
  },
};
