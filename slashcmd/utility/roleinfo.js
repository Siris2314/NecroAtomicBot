const { ApplicationCommandOptionType } = require("discord.js");
const { roleEmbed } = require("../../classes/info");

module.exports = {
  name: "roleinfo",
  description: "Get information of a role",
  options: [{ name: "role", description: "Role Info with permissions", type: ApplicationCommandOptionType.Role, required: true }],
  run: async (client, interaction) => {
    await interaction.followUp({ embeds: [roleEmbed(interaction.options.getRole("role"))] });
  },
};
