const { ApplicationCommandOptionType } = require("discord.js");
const { reactionEmbed } = require("../../classes/anime");

module.exports = {
  name: "bonk",
  description: "Bonk another user",
  options: [{ name: "user", description: "User to bonk", type: ApplicationCommandOptionType.User, required: true }],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("user");
    await interaction.followUp({ embeds: [await reactionEmbed("bonk", `${interaction.user.username} bonks ${user.username}`)] });
  },
};
