const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { problem } = require("../../classes/moderation");

module.exports = {
  name: "ban",
  description: "Bans users",
  permission: "Administrator",
  options: [
    {
      name: "target",
      description: "Select who you want to ban",
      type: ApplicationCommandOptionType.User,
      required: true,
    },
    {
      name: "messages",
      description: "Delete banned user's messages",
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        {
          name: "Delete None",
          value: "0",
        },
        {
          name: "Delete past 7 days",
          value: "7",
        },
      ],
    },
    {
      name: "reason",
      description: "Provide a reason for ban",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  run: async (client, interaction) => {
    const { options } = interaction;
    const user = options.getUser("target");
    const member = options.getMember("target");
    const error = member && problem(interaction.member, member, "ban");
    if (error) return interaction.followUp(error);

    const reason = options.getString("reason") || "No Reason";
    const deleteMessageSeconds = Number(options.getString("messages")) * 24 * 60 * 60;
    await interaction.guild.members.ban(user, { reason, deleteMessageSeconds });
    await interaction.followUp({
      embeds: [new EmbedBuilder().setColor("Red").setTitle("Member Banned").setDescription(`✅ **${user.username}** has been banned`)],
    });
  },
};
