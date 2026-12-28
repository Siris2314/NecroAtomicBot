const { EmbedBuilder } = require("discord.js");
const paginate = require("../../classes/paginator");
const { chunk } = require("../../classes/util");

module.exports = {
  name: "allemoji",
  description: "View all emojis in the guild",
  async execute(message) {
    const emojis = [...message.guild.emojis.cache.values()];
    if (!emojis.length) return message.channel.send("This server has no emojis");
    const pages = [["Animated", true], ["Standard", false]].flatMap(([title, animated]) => {
      const group = emojis.filter((emoji) => Boolean(emoji.animated) === animated);
      return chunk(group, 60).map((part) =>
        new EmbedBuilder()
          .setTitle(`Emojis in ${message.guild.name}.`)
          .setDescription(`**${title} [${group.length}]**:\n${part.join(" ")}\n\n**Over all emojis [${emojis.length}]**`)
          .setColor("Random")
      );
    });
    return paginate(message, pages);
  },
};
