const { EmbedBuilder } = require("discord.js");
const Ranks = require("../../schemas/ranks");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "ranks",
  description: "Displays The Rank System",
  async execute(message) {
    const ranks = await Ranks.find({ Guild: message.guild.id }).lean();
    if (!ranks.length) return message.channel.send("No Data in database");
    const lines = ranks.map(({ Rank, Role }, index) => `#${index + 1} | **${Rank}** -> <@&${Role}>`);
    return message.channel.send({ embeds: [new EmbedBuilder().setDescription(truncate(lines.join("\n"), 4096)).setColor("Random")] });
  },
};
