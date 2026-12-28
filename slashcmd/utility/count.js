const Count = require("../../schemas/count");

module.exports = {
  name: "count",
  description: "Check the next Count",
  run: async (client, interaction) => {
    const data = await Count.findOne({ Guild: interaction.guildId }).lean();
    await interaction.followUp(data ? `Next Count In <#${data.Channel}> is ${data.Count + 1}` : "There is no counting channel in this server");
  },
};
