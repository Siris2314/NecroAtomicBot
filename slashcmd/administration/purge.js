const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { purge } = require("../../classes/purge");

module.exports = {
  name: "purge",
  description: "purge messages from channel",
  permission: "Administrator",
  options: [
    {
      name: "messages",
      description: "Enter a number of messages to clear(up to 300 messages)",
      type: ApplicationCommandOptionType.Integer,
      minValue: 1,
      maxValue: 300,
      required: true,
    },
    {
      name: "target",
      description: "User messages to be deleted",
      type: ApplicationCommandOptionType.User,
      required: false,
    },
  ],
  run: async (client, interaction) => {
    const { channel, options } = interaction;
    const user = options.getUser("target");
    const deleted = await purge(channel, options.getInteger("messages"), {
      before: interaction.id,
      filter: user ? (message) => message.author.id === user.id : undefined,
    });
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor("Green")
          .setDescription(`✅ Deleted ${deleted.length} messages ${user ? `sent by ${user.username}` : `in ${channel.name}`}`),
      ],
    });
  },
};
