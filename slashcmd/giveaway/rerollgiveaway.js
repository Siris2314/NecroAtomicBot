const { ApplicationCommandOptionType } = require("discord.js");
const { findGiveaway } = require("../../classes/giveaways");

module.exports = {
  name: "rerollgiveaway",
  description: "Reroll a giveaway",
  permission: "ManageMessages",
  options: [
    { name: "giveaway", description: "The giveaway to reroll (message ID or giveaway prize)", type: ApplicationCommandOptionType.String, required: true },
  ],
  run: async (client, interaction) => {
    const giveaway = await findGiveaway(client, interaction);
    if (!giveaway) return undefined;
    if (!giveaway.ended) return interaction.followUp("The giveaway is not ended yet.");
    await client.giveawaysManager.reroll(giveaway.messageId);
    return interaction.followUp("Giveaway rerolled!");
  },
};
