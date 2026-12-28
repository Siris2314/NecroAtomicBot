const { ApplicationCommandOptionType } = require("discord.js");
const { findGiveaway } = require("../../classes/giveaways");

module.exports = {
  name: "resumegiveaway",
  description: "Unpause a giveaway",
  permission: "ManageMessages",
  options: [
    { name: "giveaway", description: "The giveaway to resume (message ID or giveaway prize)", type: ApplicationCommandOptionType.String, required: true },
  ],
  run: async (client, interaction) => {
    const giveaway = await findGiveaway(client, interaction);
    if (!giveaway) return undefined;
    if (!giveaway.pauseOptions.isPaused) return interaction.followUp("This giveaway is not paused.");
    await client.giveawaysManager.unpause(giveaway.messageId);
    return interaction.followUp("Giveaway unpaused!");
  },
};
