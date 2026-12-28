const Schema = require("../../schemas/chatbot-channel");

module.exports = {
  name: "set-chatbot",
  description: "Sets a chatbot in a channel",
  usage: "[#channel]",
  permission: "Administrator",
  async execute(message, args, client) {
    const channel = message.mentions.channels.first() || message.channel;
    await Schema.updateOne({ Guild: message.guild.id }, { $set: { Channel: channel.id } }, { upsert: true });
    await message.channel.send(`Saved chatbot channel to ${channel}`);
  },
};
