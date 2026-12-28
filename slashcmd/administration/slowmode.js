const { ApplicationCommandOptionType } = require("discord.js");
const ms = require("ms");

const MAX_SLOWMODE = 6 * 60 * 60_000;

module.exports = {

    name:'slowmode',
    description: 'Enables slowmode in a channel',
    permission: "ManageChannels",
    options:[

        {
        name:'time',
        description:'Time for slowmode(Set it to 0, to have no slowmode)',
        type:ApplicationCommandOptionType.String,
        required:true
        }
    ],
  run: async (client, interaction) => {
    const milliseconds = ms(interaction.options.getString("time").trim());
    if (milliseconds === undefined || Number.isNaN(milliseconds)) return interaction.followUp("Not a valid time, try 10s or 5m");
    if (milliseconds === 0) {
      await interaction.channel.setRateLimitPerUser(0);
      return interaction.followUp("Slowmode has been turned off");
    }
    if (milliseconds < 1000) return interaction.followUp("Min slowmode time is 1 second");
    if (milliseconds > MAX_SLOWMODE) return interaction.followUp("Max slowmode time is 6 hours");
    await interaction.channel.setRateLimitPerUser(Math.round(milliseconds / 1000));
    return interaction.followUp(`The slowmode for this channel has been set to ${ms(milliseconds, { long: true })}`);
  },
};
