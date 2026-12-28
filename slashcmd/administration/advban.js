const { ApplicationCommandOptionType } = require("discord.js");
const { problem, notify, confirm } = require("../../classes/moderation");

module.exports = {
    name: "advban",
    description: "Bans a user",
    permissions: ["BanMembers"],
    options: [
        {
            name: 'in-guild',
            description: 'Bans users who are in the guild',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'user',
                    description: 'the user to ban',
                    required: true,
                    type: ApplicationCommandOptionType.User
                },
                {
                    name: 'reason',
                    description: 'the reason of the ban',
                    required: true,
                    type: ApplicationCommandOptionType.String
                }
            ]
        },
        {
            name: 'out-guild',
            description: 'Bans userd outside of the guild',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'user-id',
                    description: 'user id to ban (user id only!)',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'reason',
                    description: 'the reason of the ban',
                    required: true,
                    type: ApplicationCommandOptionType.String
                }
            ]
        }
    ],
  run: async (client, interaction) => {
    const { options, guild } = interaction;
    const reason = options.getString("reason");
    let user;
    if (options.getSubcommand() === "in-guild") {
      const error = problem(interaction.member, options.getMember("user"), "ban");
      if (error) return interaction.followUp(error);
      user = options.getUser("user");
    } else {
      const id = options.getString("user-id").trim();
      user = /^\d{17,20}$/.test(id) ? await client.users.fetch(id).catch(() => null) : null;
      if (!user) return interaction.followUp("There is no user with this user id!");
      const member = await guild.members.fetch(id).catch(() => null);
      const error = member && problem(interaction.member, member, "ban");
      if (error) return interaction.followUp(error);
    }

    const { confirmed, finish } = await confirm(interaction, `Are you sure you want to ban ${user.username}?`);
    if (!confirmed) return undefined;
    // Afterwards the bot may share no server with the user and could not write to them any more.
    await notify(user, `You have been banned in ${guild.name}\nReason: ${reason}\nResponsible Moderator: ${interaction.user.username}`);
    await guild.members.ban(user, { reason });
    return finish(`:white_check_mark: | ${user.username} has been banned`);
  },
};
