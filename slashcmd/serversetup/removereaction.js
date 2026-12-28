const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/reactionRoles");

module.exports = {
  name: "removereaction",
  description: "Removes Custom Role Reaction",
  permission: "ManageRoles",
  options: [{ name: "role", description: "role to be removed", type: ApplicationCommandOptionType.Role, required: true }],
  run: async (client, interaction) => {
    const role = interaction.options.getRole("role");
    const data = await Schema.findOne({ guildId: interaction.guildId });
    if (!data) return interaction.followUp("Role Reaction has not been set up in this server");
    if (!data.roles.some((entry) => entry.roleId === role.id)) {
      return interaction.followUp("That Role does not have a role reaction in this server");
    }
    data.roles = data.roles.filter((entry) => entry.roleId !== role.id);
    await data.save();
    await interaction.followUp(`Removed: ${role.name} from role reaction system`);
  },
};
