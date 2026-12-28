const { ApplicationCommandOptionType } = require("discord.js");
const { unmute } = require("../../classes/mutes");

module.exports = {
    name:'unmute',
    description: 'unmutes users',
    permission: "Administrator",
    options: [

        {

            name:'target',
            description:'Select who you want to unmute',
            type:ApplicationCommandOptionType.User,
            required:true


        },
    ],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("target");
    const done = await unmute(interaction.guild, user.id);
    await interaction.followUp(done ? `${user.username} has been unmuted` : "Member is not muted");
  },
};
