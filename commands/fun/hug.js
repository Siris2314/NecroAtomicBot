const { reactionEmbed } = require("../../classes/anime");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "hug",
  description: "Hug another user",
  usage: "<@user>",
  async execute(message, args) {
    const target = await findMember(message, args[0]);
    if (!target) return message.channel.send("Who Will U Hug? 💗");
    return message.channel.send({ embeds: [await reactionEmbed("hug", `${message.author.username} Hugs ${target.user.username} 💖`)] });
  },
};
