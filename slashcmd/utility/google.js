const { ApplicationCommandOptionType } = require("discord.js");
const { searchEmbed } = require("../../classes/lookup");

module.exports = {
  name: "google",
  description: "Searches Google",
  options: [{ name: "query", description: "The query to search for", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const embed = await searchEmbed(interaction.options.getString("query"));
    await interaction.followUp(embed ? { embeds: [embed] } : "No results found");
  },
};
