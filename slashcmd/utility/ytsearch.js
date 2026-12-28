const { ApplicationCommandOptionType } = require("discord.js");
const { videoEmbed } = require("../../classes/videos");

module.exports = {
  name: "ytsearch",
  description: "Searches YouTube for a video",
  options: [{ name: "query", description: "query to search for", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const embed = await videoEmbed(interaction.options.getString("query"));
    await interaction.followUp(embed ? { embeds: [embed] } : "No videos found! **>.<**");
  },
};
