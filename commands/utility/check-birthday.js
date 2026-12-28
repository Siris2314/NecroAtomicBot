const { EmbedBuilder } = require("discord.js");
const Birthday = require("../../schemas/birthday");

module.exports = {
  name: "check-birthday",
  description: "Checks for user birthday",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    const data = await Birthday.findOne({ User: user.id }).lean();
    if (!data) return message.channel.send("User has not set a birthday");
    return message.channel.send({
      embeds: [new EmbedBuilder().setTitle(`${user.username}'s birthday`).setDescription(`${user} birthday is on ${data.Birthday}`)],
    });
  },
};
