const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { problem } = require("../../classes/moderation");

module.exports = {
    name: "hackban",
    description: "Bans a user outside the server.",
    permission:"Administrator",
    options:[
        {
            name: "user",
            description: "The ID of the user to ban.",
            type:ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "reason",
            description: "The reason for the ban.",
            type:ApplicationCommandOptionType.String,
            required: true
        }
    ],
  run: async (client, interaction) => {
    const { guild, options } = interaction;
    const id = options.getString("user").match(/\d{17,20}/)?.[0];
    const user = id && (await client.users.fetch(id).catch(() => null));
    if (!user) return interaction.followUp("There is no user with this user id!");
    const member = await guild.members.fetch(id).catch(() => null);
    const error = member && problem(interaction.member, member, "ban");
    if (error) return interaction.followUp(error);

    await guild.members.ban(user, { reason: options.getString("reason") });
    await interaction.followUp({
      embeds: [new EmbedBuilder().setTitle("Hackban Successful").setDescription(`User ${user.username} (${id}) has been banned.`)],
    });
  },
};
