const { ApplicationCommandOptionType } = require("discord.js");
const { isValidObjectId } = require("mongoose");
const Schema = require("../../schemas/warn");

module.exports = {
  name: "removewarn",
  description: "Removes Single Warning",
  permission: "Administrator",
  options: [
    {
      name: "warnid",
      description: "ID of Warnings, use /warn check, to get the warn ID",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],
  run: async (client, interaction) => {
    const id = interaction.options.getString("warnid").trim();
    const warn = isValidObjectId(id) ? await Schema.findOneAndDelete({ _id: id, guildId: interaction.guildId }) : null;
    if (!warn) return interaction.followUp(`${id} is not a valid warning id`);
    await interaction.followUp({ content: `1 Warning has been removed from <@${warn.userId}>`, allowedMentions: { parse: [] } });
  },
};
