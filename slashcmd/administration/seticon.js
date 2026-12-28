const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { getPublicFile } = require("../../classes/http");

module.exports = {
    name: 'seticon',
    description: 'Set the icon of the server',
    permission:"Administrator",
    options: [
        {
            name: 'icon',
            description: 'Link to the picture to set',
            type:ApplicationCommandOptionType.String,
            required:true
        }
    ],
  run: async (client, interaction) => {
    if (interaction.user.id !== interaction.guild.ownerId) {
      return interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setTitle("Permission Error")
            .setDescription("Only Owner of Server Can Change the Server Icon")
            .setColor("Red")
            .setTimestamp(),
        ],
      });
    }
    let icon;
    try {
      icon = await getPublicFile(interaction.options.getString("icon"));
      await interaction.guild.setIcon(icon);
    } catch (error) {
      return interaction.followUp(`I could not set that icon. Please give a direct link to a PNG, JPG or GIF picture. (${error.message.slice(0, 200)})`);
    }
    return interaction.followUp({
      embeds: [new EmbedBuilder().setTitle("Icon Changed").setImage("attachment://icon.png").setTimestamp()],
      files: [{ attachment: icon, name: "icon.png" }],
    });
  },
};
