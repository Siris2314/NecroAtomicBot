const Schema = require("../../schemas/count");

module.exports = {
  name: "setcount",
  description: "Sets a counting game to a channel",
  usage: "[#channel]",
  permission: "Administrator",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first() || message.channel;
    await Schema.updateOne({ Guild: message.guild.id }, { $set: { Channel: channel.id, Count: 0, UserID: null } }, { upsert: true });
    await message.channel.send(`Saved counting game channel to ${channel}`);
  },
};
