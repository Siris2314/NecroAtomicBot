const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const Schema = require("../../schemas/reactionRoles");

module.exports = {
  name: "rolepanel",
  description: "Displays a panel of role reaction",
  permission: "ManageRoles",
  run: async (client, interaction) => {
    const data = await Schema.findOne({ guildId: interaction.guildId }).lean();
    const options = (data?.roles ?? [])
      .map(({ roleId, description, emoji }) => ({ role: interaction.guild.roles.cache.get(roleId), description, emoji }))
      .filter(({ role }) => role) // deleted roles
      .map(({ role, description, emoji }) => ({ label: role.name, value: role.id, description, emoji }))
      .slice(0, 25);
    if (!options.length) return interaction.followUp("Role Reaction has not been setup in this server");

    const menu = new StringSelectMenuBuilder().setCustomId("reaction-roles").setMaxValues(1).addOptions(options);
    await interaction.followUp({
      embeds: [new EmbedBuilder().setTitle("Please Select A Role").setColor("Red")],
      components: [new ActionRowBuilder().addComponents(menu)],
    });
  },
};
