const { ApplicationCommandType } = require("discord.js");
const { translate } = require("../../classes/lookup");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "translate",
  type: ApplicationCommandType.Message,
  run: async (client, interaction) => {
    const { content } = interaction.targetMessage;
    if (!content) return interaction.followUp("That message has no text");
    const { text } = await translate(content, "en");
    return interaction.followUp({ content: truncate(text, 2000), allowedMentions: { parse: [] } });
  },
};
