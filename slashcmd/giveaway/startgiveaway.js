const { ApplicationCommandOptionType, ChannelType } = require("discord.js");
const ms = require("ms");
const { MESSAGES } = require("../../classes/giveaways");

module.exports = {
  name: "startgiveaway",
  description: "start a giveaway",
  permission: "ManageMessages",
  options: [
    {
      name: "duration",
      description: "How long the giveaway should last for. Example values: 1m, 1h, 1d",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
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
    const duration = ms(/** @type {any} */ (interaction.options.getString("duration")));
    if (!(duration >= 10_000 && duration <= ms("365d"))) {
      return interaction.followUp(":x: Please use a duration like `10m`, `2h` or `1d`.");
    }
    const giveaway = await client.giveawaysManager.start(channel, {
      duration,
      winnerCount: interaction.options.getInteger("winners"),
      prize: interaction.options.getString("prize"),
      hostedBy: interaction.user,
      messages: MESSAGES,
    });
    return interaction.followUp(`Giveaway started in ${channel}! To end it early, use /endgiveaway with the ID \`${giveaway.messageId}\`.`);
  },
};
