const { ApplicationCommandOptionType } = require("discord.js");
const { findGiveaway } = require("../../classes/giveaways");

module.exports = {
  name: "pausegiveaway",
  description: "Pause a giveaway",
  permission: "ManageMessages",
  options: [
    { name: "giveaway", description: "The giveaway to pause (message ID or giveaway prize)", type: ApplicationCommandOptionType.String, required: true },
  ],
  run: async (client, interaction) => {
    const giveaway = await findGiveaway(client, interaction);
    if (!giveaway) return undefined;
    if (giveaway.ended) return interaction.followUp("This giveaway is already ended.");
    if (giveaway.isDrop) return interaction.followUp("A drop cannot be paused.");
    if (giveaway.pauseOptions.isPaused) return interaction.followUp("This giveaway is already paused.");
    await client.giveawaysManager.pause(giveaway.messageId);
    return interaction.followUp("Giveaway paused!");
  },
};
