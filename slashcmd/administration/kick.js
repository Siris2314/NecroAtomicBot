const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { problem } = require("../../classes/moderation");

module.exports = {
  name: "kick",
  description: "kicks a member from server",
  permission: "Administrator",
  options: [
    {
      name: "target",
      description: "User to be kicked",
      type: ApplicationCommandOptionType.User,
      required: true,
    },

    {
      name: "reason",
      description: "Reason for kick",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  run: async (client, interaction) => {
    const member = interaction.options.getMember("target");
    const reason = interaction.options.getString("reason") || "No Reason";
    const error = problem(interaction.member, member, "kick");
    if (error) return interaction.followUp(error);
    await member.kick(reason);
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle("Member Kicked")
          .setDescription(`✅ Member ${member.user.username} kicked from ${interaction.guild.name} for ${reason}`)
          .setTimestamp(),
      ],
    });
  },
};
