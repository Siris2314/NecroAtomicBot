const Schema = require("../../schemas/modlogs");

module.exports = {
  name: "setlog",
  description: "Sets a mod log channel",
  usage: "[#channel]",
  permission: "Administrator",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first() || message.channel;
    await Schema.updateOne({ Guild: message.guild.id }, { $set: { Channel: channel.id } }, { upsert: true });
    await message.channel.send(`Mod Log Channel has been set to ${channel}`);
  },
};
