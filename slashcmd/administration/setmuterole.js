const { ApplicationCommandOptionType } = require("discord.js");
const MuteRole = require("../../schemas/muterole");

module.exports = {
    name: 'setmuterole',
    description: 'Set the role that will be given to be users to be Muted',
    permission:"Administrator",
    options: [
        {
            name: 'role',
            description: 'The role to set as the mute role.',
            type: ApplicationCommandOptionType.Role,
            required: true
        }
    ],
  run: async (client, interaction) => {
    const role = interaction.options.getRole("role");
    if (role.managed || role.position >= interaction.guild.members.me.roles.highest.position) {
      return interaction.followUp("I cannot give that role. My own role has to be above it.");
    }
    await MuteRole.updateOne({ Guild: interaction.guildId }, { $set: { Role: role.id } }, { upsert: true });
    await interaction.followUp({ content: `Set the mute role to ${role}`, allowedMentions: { parse: [] } });
  },
};
