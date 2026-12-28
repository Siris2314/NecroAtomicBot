const { ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");

module.exports = {
  name: "avatar",
  description: "Avatar Slash Command",
  options: [{ name: "target", description: "Select whose profile pic you want to see", type: ApplicationCommandOptionType.User, required: true }],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("target");
    const buttons = /** @type {const} */ (["png", "jpg", "webp"]).map((extension) =>
      new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(extension.toUpperCase()).setURL(user.displayAvatarURL({ extension, size: 4096 }))
    );
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: `${user.tag} Avatar`, iconURL: user.displayAvatarURL() })
          .setImage(user.displayAvatarURL({ size: 4096 }))
          .setColor("Random")
          .setTimestamp(),
      ],
      components: [new ActionRowBuilder().addComponents(buttons)],
    });
  },
};
