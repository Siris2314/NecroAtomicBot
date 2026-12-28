const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");

const SIZES = [512, 1024, 2048, 4096];

module.exports = {
  name: "banner",
  description: "Returns a User's banner",
  options: [
    { name: "user", description: "Select user who's you want to see", type: ApplicationCommandOptionType.User, required: true },
    {
      name: "size", description: "Select the size of the banner(Default: 2048)", type: ApplicationCommandOptionType.Integer, required: false,
      choices: SIZES.map((size) => ({ name: String(size), value: size })),
    },
  ],
  run: async (client, interaction) => {
    const user = await interaction.options.getUser("user").fetch(); // banners are only part of a full profile
    const url = user.bannerURL({ size: interaction.options.getInteger("size") ?? 2048 });
    const embed = new EmbedBuilder().setColor(user.accentColor ?? "#2F3136");
    if (url) embed.setTitle(`${user.username}'s banner`).setImage(url);
    else if (user.accentColor) embed.setTitle(`${user.username} does not have a banner, so here is their accent color`).setDescription(user.hexAccentColor);
    else embed.setTitle(`${user.username} does not have a banner`);
    await interaction.followUp({ embeds: [embed] });
  },
};
