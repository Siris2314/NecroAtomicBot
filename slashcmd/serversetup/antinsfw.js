const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/nsfw");
const { toggle } = require("../../classes/options");

module.exports = {
  name: "antinsfw",
  description: "Removes pictures that look NSFW",
  permission: "Administrator",
  options: [toggle("Enable/Disable Anti-NSFW System")],
  run: async (client, interaction) => {
    const key = { Server: interaction.guildId };
    const enable = interaction.options.getString("choice") === "enable";
    const word = enable ? "Enabled" : "Disabled";
    const wasEnabled = Boolean(await Schema.exists(key));
    const embed = new EmbedBuilder()
      .setColor(client.color.invis)
      .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL() ?? undefined })
      .setTimestamp();

    if (wasEnabled === enable) {
      embed.setTitle(`NSFW Filter System is Already ${word} :x:`);
    } else {
      if (enable) await Schema.create(key);
      else await Schema.deleteMany(key);
      embed.setTitle(`NSFW Filter System has been ${word} :white_check_mark:`).setDescription(`${word} by ${interaction.user.username}`);
    }
    await interaction.followUp({ embeds: [embed] });
  },
};
