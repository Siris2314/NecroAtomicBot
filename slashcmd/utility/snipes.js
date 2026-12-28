const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "snipes",
  description: "Snipe Messages in a Channel",
  run: async (client, interaction) => {
    const message = client.snipes.get(interaction.channelId);
    if (!message) return interaction.followUp("There Are No Deleted Messages");
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
          .setColor("#000488")
          .setDescription(message.content || null)
          .setImage(message.image ?? null)
          .setTimestamp(),
      ],
    });
  },
};
