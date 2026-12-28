// Every message of the music player is made here, so that all of them look the same.
const { EmbedBuilder, escapeMarkdown } = require("discord.js");
const { chunk, formatSeconds, truncate } = require("../util");

const COLOR = "#5865F2";
const ERROR_COLOR = "#ED4245";
const SONGS_PER_PAGE = 10;
const LOOP_NAMES = ["off", "song", "queue"];

const SITES = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)spotify\.com$/, "Spotify"],
  [/(^|\.)soundcloud\.com$/, "SoundCloud"],
  [/(^|\.)bandcamp\.com$/, "Bandcamp"],
  [/(^|\.)mixcloud\.com$/, "Mixcloud"],
];

const safe = (text, max) => escapeMarkdown(truncate(text, max));
const bold = (text, max = 150) => `**${safe(text, max)}**`;
const count = (songs) => `${songs} song${songs === 1 ? "" : "s"}`;
const picture = (url) => (/^https?:\/\//.test(url ?? "") && URL.canParse(url) ? url : null);

/** A single line, for small commands. */
const note = (text) => new EmbedBuilder().setColor(COLOR).setDescription(truncate(text, 4096));
const problem = (text) => new EmbedBuilder().setColor(ERROR_COLOR).setDescription(truncate(text, 4096));

function siteOf(song) {
  if (song.site) return song.site;
  if (song.live) return "Radio";
  if (song.direct) return "Audio file";
  if (!URL.canParse(song.url ?? "")) return null;
  const { hostname } = new URL(song.url);
  return SITES.find(([hosts]) => hosts.test(hostname))?.[1] ?? null;
}

const lengthOf = (song) => (song.live ? "🔴 LIVE" : song.duration === "Unknown" ? null : `\`${song.duration}\``);

const detailsOf = (song) =>
  [lengthOf(song), siteOf(song), song.requestedBy && `requested by ${safe(song.requestedBy, 80)}`].filter(Boolean).join(" · ");

function songCard(label, song, lines = []) {
  const { author } = song;
  const showAuthor = author && !song.name.toLowerCase().includes(author.toLowerCase());
  return new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: label })
    .setTitle(truncate(song.name, 256))
    // Links to uploaded files and radio streams are long and only start a download.
    .setURL(song.direct ? null : picture(song.url))
    .setDescription([showAuthor && safe(author, 200), detailsOf(song), ...lines].filter(Boolean).join("\n") || null)
    .setThumbnail(picture(song.thumbnail));
}

function progressBar(played, total, size = 16) {
  const position = Math.min(size - 1, Math.floor((played / total) * size));
  return `${"▬".repeat(position)}🔘${"▬".repeat(size - 1 - position)}`;
}

/** The card of the song that is playing. `progress` adds how far it is. */
function nowPlayingCard(queue, { progress = false } = {}) {
  const song = queue.playing;
  const lines = [];
  if (song.otherVersion) lines.push("⚠️ This is probably another version of the song.");
  if (progress) {
    const played = formatSeconds(queue.playedSeconds);
    lines.push("", song.live || !song.seconds ? `Playing for ${played}` : `${progressBar(queue.playedSeconds, song.seconds)} \`${played} / ${song.duration}\``);
  }
  const next = queue.songs[1];
  const footer = [next ? `Up next: ${truncate(next.name, 150)}` : "Nothing else in the queue"];
  if (queue.repeatMode) footer.push(`Loop: ${LOOP_NAMES[queue.repeatMode]}`);
  if (queue.volume !== 100) footer.push(`Volume: ${queue.volume}`);
  return songCard(queue.paused ? "⏸️ Paused" : "🎵 Now playing", song, lines).setFooter({ text: footer.join("  •  ") });
}

const playedCard = (queue) => songCard("✔️ Played", queue.playing);

const addedCard = (song, position) => songCard("➕ Added to the queue", song).setFooter({ text: `Number ${position} in the queue` });

const playlistCard = (playlist, songs) =>
  new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: "➕ Playlist added" })
    .setTitle(truncate(playlist.name || "Playlist", 256))
    .setDescription(`${count(songs.length)}${songs[0].requestedBy ? ` · requested by ${safe(songs[0].requestedBy, 80)}` : ""}`)
    .setThumbnail(picture(playlist.thumbnail));

function queuePages(queue) {
  const seconds = queue.songs.reduce((sum, song) => sum + (song.seconds || 0), 0);
  const line = (song, number) => `\`${number}.\` ${[safe(song.name, 100), lengthOf(song)].filter(Boolean).join(" · ")}`;
  const [, ...waiting] = queue.songs;
  const groups = waiting.length ? chunk(waiting, SONGS_PER_PAGE) : [[]];
  return groups.map((songs, page) =>
    new EmbedBuilder()
      .setColor(COLOR)
      .setAuthor({ name: "📜 Queue" })
      .setDescription(
        [
          `**${queue.paused ? "Paused" : "Now playing"}**`,
          line(queue.playing, 1),
          "",
          "**Up next**",
          ...(songs.length ? songs.map((song, index) => line(song, page * SONGS_PER_PAGE + index + 2)) : ["Nothing yet. Add a song with `/play`."]),
        ].join("\n")
      )
      .setFooter({
        text: [count(queue.songs.length), seconds && formatSeconds(seconds), `Loop: ${LOOP_NAMES[queue.repeatMode]}`].filter(Boolean).join("  •  "),
      })
  );
}

module.exports = {
  COLOR, LOOP_NAMES, addedCard, bold, count, lengthOf, note, nowPlayingCard, playedCard, playlistCard, problem, queuePages, safe,
};
