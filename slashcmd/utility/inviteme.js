const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, OAuth2Scopes, PermissionFlagsBits,
} = require("discord.js");

const SUPPORT_SERVER = "https://discord.gg/nN3KQxt5Xr"; // leave empty to hide the button

module.exports = {
  name: "inviteme",
  description: "Get Links To Invite Me",
  run: async (client, interaction) => {
    const invite = client.generateInvite({
      scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands], permissions: [PermissionFlagsBits.Administrator],
    });
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel("Invite Me!").setURL(invite).setStyle(ButtonStyle.Link));
    if (SUPPORT_SERVER) row.addComponents(new ButtonBuilder().setLabel("Support Server").setURL(SUPPORT_SERVER).setStyle(ButtonStyle.Link));
    await interaction.followUp({ embeds: [new EmbedBuilder().setColor("White").setDescription("Take Your Links")], components: [row] });
  },
};
