const { ApplicationCommandOptionType, ChannelType } = require("discord.js");
const { MESSAGES } = require("../../classes/giveaways");

module.exports = {
  name: "drop",
  description: "Creates a drop giveaway",
  permission: "ManageMessages",
  options: [
    {
      name: "winners", description: "How many winners the giveaway should have",
      type: ApplicationCommandOptionType.Integer, min_value: 1, max_value: 50, required: true,
    },
    {
      name: "prize", description: "What the prize of the giveaway should be",
      type: ApplicationCommandOptionType.String, max_length: 256, required: true,
    },
    {
      name: "channel", description: "The channel to start the giveaway in", type: ApplicationCommandOptionType.Channel,
      channel_types: [ChannelType.GuildText, ChannelType.GuildAnnouncement], required: true,
    },
  ],
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel");
    await client.giveawaysManager.start(channel, {
      isDrop: true,
      winnerCount: interaction.options.getInteger("winners"),
      prize: interaction.options.getString("prize"),
      hostedBy: interaction.user,
      messages: MESSAGES,
    });
    return interaction.followUp(`Giveaway started in ${channel}!`);
  },
};
