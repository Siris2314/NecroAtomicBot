const { ApplicationCommandOptionType } = require("discord.js");

module.exports = {
    name:'transferowner',
    description: 'Transfers ownership of the guild',
    options:[

        {
            name:'user',
            description:'User to transfer ownership to',
            type:ApplicationCommandOptionType.User,
            required:true
        }

    ],
  run: async (client, interaction) => {
    const { guild } = interaction;
    if (interaction.user.id !== guild.ownerId) return interaction.followUp("You must be the owner of the guild to use this command");
    const member = interaction.options.getMember("user");
    if (!member || member.user.bot) return interaction.followUp("Please choose a member of this server");
    // Discord only accepts this from the owner's own account, never from a bot.
    return interaction.followUp(
      `Discord does not let bots hand over a server. To make ${member} the owner, open **Server Settings > Members**, ` +
        `press the three dots next to ${member.user.username}, and choose **Transfer Ownership**.`
    );
  },
};
