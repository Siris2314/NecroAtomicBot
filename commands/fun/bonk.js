const { reactionEmbed } = require("../../classes/anime");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "bonk",
  description: "Bonk another user",
  usage: "<@user>",
  async execute(message, args) {
    const target = await findMember(message, args[0]);
    if (!target) return message.channel.send("Who Will U Bonk??????????");
    return message.channel.send({ embeds: [await reactionEmbed("bonk", `${message.author.username} bonks ${target.user.username}`)] });
  },
};
