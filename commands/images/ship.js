const { EmbedBuilder } = require("discord.js");
const { ship } = require("../../classes/memes");

module.exports = {
  name: "ship",
  description: "Relationship Calculator",
  usage: "<@user> [@user]",
  async execute(message) {
    const users = [...message.mentions.users.values()];
    if (!users.length) return message.channel.send("Please mention one or two people to ship");
    if (users.length > 2) return message.channel.send("Can only ship 2 people at a time!");
    const [first, second] = users.length === 2 ? users : [message.author, users[0]];
    const chance = Math.floor(Math.random() * 101);
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("**Relationship Calculator**")
          .setColor("#ff6050")
          .setImage("attachment://love.png")
          .setDescription(`${first.username} and ${second.username} chances of a relationship are ${chance}%`)
          .setTimestamp(),
      ],
      files: [{ attachment: await ship(first, second, chance), name: "love.png" }],
    });
  },
};
