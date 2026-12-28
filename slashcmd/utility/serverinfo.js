const { serverEmbed } = require("../../classes/info");

module.exports = {
  name: "serverinfo",
  description: "Returns Info About Server",
  run: async (client, interaction) => {
    await interaction.followUp({ embeds: [await serverEmbed(interaction.guild)] });
  },
};
