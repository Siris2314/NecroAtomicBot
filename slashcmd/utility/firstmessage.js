const { EmbedBuilder } = require("discord.js");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "firstmessage",
  description: "Fetches First Message in a Channel",
  run: async (client, interaction) => {
    const message = (await interaction.channel.messages.fetch({ limit: 1, after: "1", cache: false })).first();
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setDescription(
            [
              `**Message Content:** ${truncate(message.content, 3500) || "(no text)"}`,
              `**Sent By:** ${message.author}`,
              `**Date sent:** <t:${Math.floor(message.createdTimestamp / 1000)}:R>`,
              `**URL:** [Click Me](${message.url})`,
            ].join("\n")
          )
          .setThumbnail(interaction.guild.iconURL())
          .setColor(client.color.turquoise)
          .setTimestamp(),
      ],
    });
  },
};
