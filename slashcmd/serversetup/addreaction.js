const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/reactionRoles");

const MAX_ROLES = 25; // a select menu cannot hold more

module.exports = {
  name: "addreaction",
  description: "Add a Custom Role Reaction",
  permission: "ManageRoles",
  options: [
    { name: "role", description: "role to be selected", type: ApplicationCommandOptionType.Role, required: true },
    { name: "description", description: "Role Description", type: ApplicationCommandOptionType.String, required: true, maxLength: 100 },
    { name: "emoji", description: "Emoji to be reacted to", type: ApplicationCommandOptionType.String, required: true },
  ],
  run: async (client, interaction) => {
    const role = interaction.options.getRole("role");
    const description = interaction.options.getString("description");
    const emoji = interaction.options.getString("emoji").trim();

    if (role.managed || role.id === interaction.guildId || role.position >= interaction.guild.members.me.roles.highest.position) {
      return interaction.followUp("Cannot Assign a Role that is higher than me");
    }
    if (role.position >= interaction.member.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
      return interaction.followUp("You cannot offer a role that is not below your own");
    }
    if (!/^<a?:\w+:\d+>$/.test(emoji) && !/^\p{RGI_Emoji}$/v.test(emoji)) {
      return interaction.followUp("Please give one emoji, such as 🎮");
    }

    const data = (await Schema.findOne({ guildId: interaction.guildId })) ?? new Schema({ guildId: interaction.guildId, roles: [] });
    const others = data.roles.filter((entry) => entry.roleId !== role.id);
    if (others.length >= MAX_ROLES) return interaction.followUp(`A role panel can hold ${MAX_ROLES} roles`);
    data.roles = [...others, { roleId: role.id, description, emoji }];
    await data.save();
    await interaction.followUp(`Created a new role reaction for ${role.name}`);
  },
};
