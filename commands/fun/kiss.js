const { reactionEmbed } = require("../../classes/anime");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "kiss",
  description: "Kiss another user",
  usage: "<@user>",
  async execute(message, args) {
    const target = await findMember(message, args[0]);
    if (!target) return message.channel.send("Who Will U Kiss? 💗");
    if (target.id === message.author.id) return message.channel.send("You can't kiss yourself!");
    return message.channel.send({ embeds: [await reactionEmbed("kiss", `${message.author.username} kisses ${target.user.username} 💖`)] });
  },
};
