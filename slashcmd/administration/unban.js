const { ApplicationCommandOptionType } = require("discord.js");

module.exports = {
    name:'unban',
    description: 'unbans members',
    permission: 'BanMembers',
    options:[
        {
            name:'user',
            description:'User who you want to unban (paste the user id)',
            type:ApplicationCommandOptionType.User,
            required:true,
        }
    ],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("user");
    const ban = await interaction.guild.bans.fetch(user.id).catch(() => null);
    if (!ban) return interaction.followUp("User is not banned from server");
    await interaction.guild.bans.remove(user.id);
    await interaction.followUp(`Unbanned user ${user.username}`);
  },
};
