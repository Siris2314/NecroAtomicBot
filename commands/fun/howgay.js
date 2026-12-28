const { EmbedBuilder } = require("discord.js");
const { rainbow } = require("../../classes/memes");

module.exports = {
  name: "howgay",
  description: "Gay Rate Command",
  usage: "[@user]",
  async execute(message, args, client) {
    const user = message.mentions.users.first() ?? message.author;
    const rate = Math.floor(Math.random() * 101);
    const embed = new EmbedBuilder()
      .setTitle("Gayrate Machine")
      .setColor("Random")
      .setDescription(`${user.username} is \`${rate}%\` gay 🏳️‍🌈`)
      .setFooter({ text: client.user.username, iconURL: client.user.displayAvatarURL() });
    if (rate < 70) return message.channel.send({ embeds: [embed] });
    embed.setImage("attachment://rainbow.png");
    return message.channel.send({ embeds: [embed], files: [{ attachment: await rainbow(user), name: "rainbow.png" }] });
  },
};
