const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/count");

module.exports = {
    name:'setcount',
    description:'Sets the next Count Number',
    category: "administration",
    permissions: ["Administrator"],
options: [
    {
name: "channel",
description: "Select A Channel for Counting",
type: ApplicationCommandOptionType.Channel,
required: true
    },
    {
        name: "number",
        description: "Set a number for the count",
        type: ApplicationCommandOptionType.Integer,
        minValue: 1,
        required: true
    }
],
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel");
    const data = await Schema.findOne({ Guild: interaction.guildId });
    if (data?.Channel !== channel.id) return interaction.followUp(`Theres no Counting System Set in  ${channel}`);
    const number = interaction.options.getInteger("number");
    data.Count = number - 1;
    data.UserID = null;
    await data.save();
    await interaction.followUp(`Next Number Set to ${number}`);
  },
};
