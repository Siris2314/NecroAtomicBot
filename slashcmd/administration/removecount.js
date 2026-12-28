const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/count");

module.exports = {
    name:'removecount',
    description:'Disables Counting System',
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
    await data.deleteOne();
    await interaction.followUp("Counting system Disabled.");
  },
};
