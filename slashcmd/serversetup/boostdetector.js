const { ApplicationCommandOptionType, ChannelType } = require("discord.js");
const Schema = require("../../schemas/boostsystem");
const { toggle } = require("../../classes/options");

module.exports = {
  name: "boostdetector",
  description: "Boost Detection System",
  permission: "Administrator",
  options: [
    {
      name: "channel",
      description: "Channel to send the boost detection message to",
      type: ApplicationCommandOptionType.Channel,
      channelTypes: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
      required: true,
    },
    toggle("Enable/Disable Boost Detection System"),
  ],
  run: async (client, interaction) => {
    const key = { Server: interaction.guildId };
    const channel = interaction.options.getChannel("channel");
    if (interaction.options.getString("choice") === "enable") {
      await Schema.updateOne(key, { $set: { Channel: channel.id } }, { upsert: true });
      return interaction.followUp(`Boost Detection System has been enabled in ${channel}`);
    }
    const { deletedCount } = await Schema.deleteMany(key);
    return interaction.followUp(`Boost Detection System ${deletedCount ? "has been" : "is already"} disabled`);
  },
};
