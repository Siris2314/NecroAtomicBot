const { ApplicationCommandOptionType, ChannelType } = require("discord.js");
const Schema = require("../../schemas/jointocreatevc");

module.exports = {
  name: "jointocreatevc",
  description: "Join to Create VC feature",
  permission: "Administrator",
  options: [
    {
      name: "voicechannel",
      description: "The voice channel for the Join to Create VC feature",
      type: ApplicationCommandOptionType.Channel,
      channelTypes: [ChannelType.GuildVoice],
      required: true,
    },
    {
      name: "option",
      description: "Option to Enable/Disable the Join to Create VC feature",
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: ["enable", "disable", "update"].map((name) => ({ name, value: name })),
    },
  ],
  run: async (client, interaction) => {
    const key = { guildId: interaction.guildId };
    const channel = interaction.options.getChannel("voicechannel");
    const option = interaction.options.getString("option");

    if (option === "disable") {
      const { deletedCount } = await Schema.deleteMany(key);
      return interaction.followUp(`Join to Create VC feature ${deletedCount ? "has been disabled" : "was never enabled"}`);
    }
    if (option === "enable" && (await Schema.exists(key))) {
      return interaction.followUp("Join to Create VC feature is already enabled. Choose update to change the channel.");
    }
    await Schema.updateOne(key, { $set: { channelId: channel.id } }, { upsert: true });
    return interaction.followUp(`Join to Create VC feature has been ${option}d: join ${channel} to get your own channel`);
  },
};
