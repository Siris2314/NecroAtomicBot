const { ApplicationCommandType } = require("discord.js");
const { memberEmbed } = require("../../classes/info");

module.exports = {
  name: "usercontext",
  type: ApplicationCommandType.User,
  run: async (client, interaction) => {
    if (!interaction.targetMember) return interaction.followUp("That user is not in this server any more");
    return interaction.followUp({ embeds: [await memberEmbed(interaction.targetMember)] });
  },
};
