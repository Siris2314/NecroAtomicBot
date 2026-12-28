const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const ms = require("ms");
const { problem, notify } = require("../../classes/moderation");

const MAX_TIMEOUT = 28 * 24 * 60 * 60_000;

module.exports = {
    name: 'timeout',
    description: 'Timeout a user for a specified amount of time.',
    permission:"ModerateMembers",
    options:[
        {
            name: 'user',
            description: 'The user to timeout.',
            type:ApplicationCommandOptionType.User,
            required: true
        },
        {
            name: 'time',
            description: 'The amount of time to timeout the user for, e.g.(1d, 1h, 1m, 1s.',
            type:ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "choice",
            description: "Turn on or off the timeout.",
            type: ApplicationCommandOptionType.String,
            required: true,
            choices: [
              {
                name: "on",
                value: "on",
              },
              {
                name: "off",
                value: "off",
              },
            ],
          },
          {
              name:'reason',
              description: 'The reason for the timeout.',
              type: ApplicationCommandOptionType.String,
              required: false
          },
    ],
  run: async (client, interaction) => {
    const { options, guild } = interaction;
    const member = options.getMember("user");
    const reason = options.getString("reason") || "No Reason";
    const error = problem(interaction.member, member, "time out");
    if (error) return interaction.followUp(error);

    if (options.getString("choice") === "off") {
      await member.timeout(null, reason);
      await notify(member, `Your timeout in ${guild.name} has expired`);
      return interaction.followUp(`The timeout of ${member} is over`);
    }
    const duration = ms(options.getString("time"));
    if (!(duration > 0) || duration > MAX_TIMEOUT) return interaction.followUp("Please give a time between 1s and 28d, such as 10m or 1h");
    await member.timeout(duration, reason);
    const until = Math.floor((Date.now() + duration) / 1000);
    await notify(member, {
      embeds: [
        new EmbedBuilder()
          .setTitle("You have been timed out")
          .setDescription(`You have been timed out in ${guild.name} for ${reason}, your time out will end <t:${until}:F>`)
          .setTimestamp()
          .setColor("Red"),
      ],
    });
    return interaction.followUp(`${interaction.member}, you have timed out ${member} for ${ms(duration, { long: true })}`);
  },
};
