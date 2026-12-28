const { EmbedBuilder } = require("discord.js");
const { requireQueue, controls } = require("../../classes/music/helpers");
const paginate = require("../../classes/paginator");
const { chunk, truncate, formatSeconds } = require("../../classes/util");

const PAGE_SIZE = 20;

module.exports = {
  name: "queue",
  description: "Returns Queue of Music In Current Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const total = queue.songs.reduce((sum, song) => sum + song.seconds, 0);
    const pages = chunk(queue.songs, PAGE_SIZE).map((songs, page) =>
      new EmbedBuilder()
        .setTitle(`Queue in **${interaction.guild.name}**`)
        .setDescription(
          songs.map((song, id) => `**${page * PAGE_SIZE + id + 1}**. ${truncate(song.name, 120)} - \`${song.duration}\``).join("\n")
        )
        .setFooter({ text: truncate(`${queue.songs.length} songs, ${formatSeconds(total)} | Now: ${queue.nowPlaying.name}`, 2000) })
        .setColor("#F0EAD6")
    );
    if (pages.length === 1) return interaction.followUp({ embeds: pages, components: [controls()] });
    await paginate(interaction, pages);
  },
};
