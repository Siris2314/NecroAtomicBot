const { ApplicationCommandOptionType } = require("discord.js");
const { twitchEmbed } = require("../../classes/lookup");

module.exports = {
  name: "twitchinfo",
  description: "Gets information about a Twitch streamer",
  options: [{ name: "streamer", description: "The name of the streamer", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const name = interaction.options.getString("streamer").trim().toLowerCase();
    const embed = /^\w{2,25}$/.test(name) ? await twitchEmbed(name) : null;
    await interaction.followUp(embed ? { embeds: [embed] } : "Streamer not found");
  },
};
