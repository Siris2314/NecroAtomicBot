const { ApplicationCommandOptionType } = require("discord.js");
const { findGiveaway } = require("../../classes/giveaways");

module.exports = {
  name: "endgiveaway",
  description: "ends a giveaway",
  permission: "ManageMessages",
  options: [
    { name: "giveaway", description: "The giveaway to end (message ID or giveaway prize)", type: ApplicationCommandOptionType.String, required: true },
  ],
  run: async (client, interaction) => {
    const giveaway = await findGiveaway(client, interaction);
    if (!giveaway) return undefined;
    if (giveaway.ended) return interaction.followUp("This giveaway is already ended.");
    await client.giveawaysManager.end(giveaway.messageId);
    return interaction.followUp("Giveaway ended!");
  },
};
