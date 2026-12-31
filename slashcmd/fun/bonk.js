const { ApplicationCommandOptionType } = require("discord.js");
const { reaction } = require("../../classes/anime");

module.exports = {
  name: "bonk",
  description: "Bonk another user",
  options: [{ name: "user", description: "User to bonk", type: ApplicationCommandOptionType.User, required: true }],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("user");
    await interaction.followUp(await reaction("bonk", `${interaction.user.username} bonks ${user.username}`));
  },
};
