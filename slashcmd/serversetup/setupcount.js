const { ApplicationCommandOptionType, ChannelType } = require("discord.js");
const Schema = require("../../schemas/count");

module.exports = {
  name: "setupcount",
  description: "Sets a counting game to a channel",
  permission: "Administrator",
  options: [
    {
      name: "channel",
      description: "Select A Channel for Counting",
      type: ApplicationCommandOptionType.Channel,
      channelTypes: [ChannelType.GuildText],
      required: true,
    },
  ],
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel");
    await Schema.updateOne({ Guild: interaction.guildId }, { $set: { Channel: channel.id, Count: 0, UserID: null } }, { upsert: true });
    await interaction.followUp(`Saved Counting Channel to ${channel}. The first number is 1.`);
  },
};
