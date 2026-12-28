const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const ms = require("ms");
const { mute } = require("../../classes/mutes");
const { problem } = require("../../classes/moderation");

module.exports = {
  name: "mute",
  description: "mutes users",
  permission: "Administrator",
  options: [
    {
      name: "target",
      description: "Select who you want to mute",
      type: ApplicationCommandOptionType.User,
      required: true,
    },

    {
      name: "reason",
      description: "Provide reason to mute",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
    {
      name: "preset-time",
      description: "Select from a preset time",
      type: ApplicationCommandOptionType.String,
      required: false,
      choices: [
        {
          name: "1 Hour",
          value: "1h",
        },
        {
          name: "1 Day",
          value: "1d",
        },
        {
          name: "5 Seconds",
          value: "5s",
        },
      ],
    },
    {
      name: "custom-time",
      description: "Provide from a custom time (1s/1h/1d)",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  run: async (client, interaction) => {
    const { options } = interaction;
    const target = options.getMember("target");
    const reason = options.getString("reason") || "No Reason";
    const time = options.getString("custom-time") || options.getString("preset-time");
    const duration = time ? ms(time) : undefined;
    if (time && !(duration > 0)) return interaction.followUp("Not a valid time, try 10m, 1h or 1d");
    const error = problem(interaction.member, target, "mute");
    if (error) return interaction.followUp(error);

    if (!(await mute(target, { duration, channelId: interaction.channelId }))) {
      return interaction.followUp(`${target.displayName} has already been muted.`);
    }
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle("Member Muted")
          .setDescription(`✅ ${target.user.username} has been muted for ${reason}, duration of mute ${time ?? "Forever"}`)
          .setColor("Red")
          .setTimestamp(),
      ],
    });
  },
};
