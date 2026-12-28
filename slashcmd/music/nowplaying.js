const { EmbedBuilder } = require("discord.js");
const { requireQueue, controls, progressBar } = require("../../classes/music/helpers");
const { formatSeconds, truncate } = require("../../classes/util");

module.exports = {
  name: "nowplaying",
  description: "Shows the current song playing",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const song = queue.nowPlaying;
    const embed = new EmbedBuilder()
      .setTitle("**Currently Playing**")
      .setColor(client.color.invis)
      .addFields({ name: "Song Name", value: truncate(song.name, 1024) })
      .setDescription(`${progressBar(queue.playedSeconds, song.seconds)} ${formatSeconds(queue.playedSeconds)}/${song.duration}`)
      .setThumbnail(song.thumbnail)
      .setURL(song.url)
      .setTimestamp();
    if (song.requestedBy) embed.setFooter({ text: `Requested by ${song.requestedBy}` });
    await interaction.followUp({ embeds: [embed], components: [controls()] });
  },
};
