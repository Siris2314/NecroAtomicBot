const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/count");

module.exports = {
    name:'resetcount',
    description:'Resets the counting.',
    category: "administration",
    permissions: ["Administrator"],
options: [
    {
name: "channel",
description: "Select A Channel for Counting",
type: ApplicationCommandOptionType.Channel,
required: true
    }
],
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel");
    const data = await Schema.findOne({ Guild: interaction.guildId });
    if (data?.Channel !== channel.id) return interaction.followUp(`Theres no Counting System Set in  ${channel}`);
    data.Count = 0;
    data.UserID = null;
    await data.save();
    await interaction.followUp("Counting System Resetted.");
  },
};
