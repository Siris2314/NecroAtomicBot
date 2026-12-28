const { EmbedBuilder } = require("discord.js");
const { requireQueue } = require("../../classes/music/helpers");
const paginate = require("../../classes/paginator");
const { getJSON } = require("../../classes/http");
const { chunk, truncate } = require("../../classes/util");

const LINES_PER_PAGE = 40;

/** Looks the song up on lrclib.net, a free lyrics database that needs no key. */
async function findLyrics(song) {
  const results = await getJSON("https://lrclib.net/api/search", { query: { q: song.name.replace(/\s[-–]\s/, " ") } });
  const withText = results.filter((result) => result.plainLyrics);
  // The search is loose, so prefer the version whose length matches.
  return withText.sort((a, b) => Math.abs(a.duration - song.seconds) - Math.abs(b.duration - song.seconds))[0];
}

module.exports = {
  name: "lyrics",
  description: "Finds Lyrics For Currently Playing Song",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const song = queue.nowPlaying;
    const result = await findLyrics(song).catch(() => null);
    if (!result) return interaction.followUp(`Could not find lyrics for ${song.name}`);

    const pages = chunk(result.plainLyrics.split("\n"), LINES_PER_PAGE).map((lines) =>
      new EmbedBuilder()
        .setTitle(truncate(`Lyrics for ${result.artistName} - ${result.trackName}`, 256))
        .setDescription(truncate(lines.join("\n"), 4096) || "\u200b")
        .setTimestamp()
        .setColor("#F0EAD6")
    );
    await paginate(interaction, pages, { time: 10 * 60_000 });
  },
};
