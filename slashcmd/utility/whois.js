const { ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ButtonStyle } = require("discord.js");
const { memberEmbed } = require("../../classes/info");

module.exports = {
  name: "whois",
  description: "Shows Userinfo",
  options: [{ name: "user", description: "Mention that user", type: ApplicationCommandOptionType.User, required: false }],
  run: async (client, interaction) => {
    const user = interaction.options.getUser("user") ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) return interaction.followUp("That user is not in this server");
    const link = (emoji, url) => new ButtonBuilder().setEmoji(emoji).setStyle(ButtonStyle.Link).setURL(url);
    return interaction.followUp({
      embeds: [await memberEmbed(member)],
      components: [
        new ActionRowBuilder().addComponents(
          link("🔎", `https://discord.com/users/${user.id}`), link("🖼", user.displayAvatarURL({ size: 4096 }))
        ),
      ],
    });
  },
};
