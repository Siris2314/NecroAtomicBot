const { EmbedBuilder } = require("discord.js");
const { findArtifact, iconUrl } = require("../../classes/genshin");

module.exports = {
  name: "genshinartifacts",
  description: "Returns Artifacts from Genshin Impact",
  usage: "<artifact name>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please provide the name of an artifact set, for example `gladiator`");
    const set = findArtifact(args.join(" "));
    if (!set) return message.channel.send("Incorrect artifact name");
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`Genshin Impact - ${set.name}`)
          .setDescription("Genshin impact artifact info")
          .addFields(
            { name: "Rarity", value: `${set.rarity} ⭐`, inline: true },
            { name: "2 Piece Bonus", value: set.effect2Pc || set.effect1Pc || "None", inline: true },
            { name: "4 Piece Bonus", value: set.effect4Pc || "None", inline: true }
          )
          .setThumbnail(iconUrl(set))
          .setTimestamp(),
      ],
    });
  },
};
