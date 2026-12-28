const { EmbedBuilder } = require("discord.js");
const { findCharacter, iconUrl } = require("../../classes/genshin");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "genshinchar",
  description: "Returns Genshin Characters",
  usage: "<character>",
  async execute(message, args) {
    const character = findCharacter(args.join(" "));
    if (!character) return message.channel.send("Character not in database");
    const fields = {
      Titles: character.title,
      Element: character.elementText,
      "Weapon Type": character.weaponText,
      Gender: character.gender,
      Region: character.region,
      Rarity: character.rarity,
      Birthday: character.birthday,
      Constellation: character.constellation,
      Substat: character.substatText,
      Affiliation: character.affiliation,
      Description: character.description,
    };
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`**${character.name}**`)
          .setThumbnail(iconUrl(character))
          .setColor("Random")
          .addFields(Object.entries(fields).map(([name, value]) => ({ name: `${name}:`, value: truncate(value || "Unknown", 1024) })))
          .setTimestamp()
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() }),
      ],
    });
  },
};
