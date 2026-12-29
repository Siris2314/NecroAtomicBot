const { ActionRowBuilder, ApplicationCommandOptionType, MessageFlags, StringSelectMenuBuilder } = require("discord.js");
const { bold, lengthOf, note, problem, safe } = require("../../classes/music/embeds");
const { answer, refuse, requireVoice, reportError } = require("../../classes/music/helpers");
const { isAudioFile } = require("../../classes/music/direct");
const library = require("../../classes/music/library");
const { searchStations } = require("../../classes/music/radio");
const resolver = require("../../classes/music/resolver");
const { truncate } = require("../../classes/util");

/** Shows the matches in a menu and waits for the member to pick one. */
async function choose(interaction, query, songs) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId("play:choose")
    .setPlaceholder("Pick one to play")
    .addOptions(
      songs.map((song, id) => ({
        label: truncate(song.name, 100),
        description: truncate([song.live ? "Live radio" : song.duration, song.library ? "From the library" : song.author].filter(Boolean).join(" · "), 100),
        value: String(id),
      }))
    );
  const message = await interaction.editReply({
    embeds: [
      note(songs.map((song, id) => `\`${id + 1}.\` ${[safe(song.name, 150), lengthOf(song), song.library && "💾 Library"].filter(Boolean).join(" · ")}`).join("\n"))
        .setAuthor({ name: "🔎 Search results" })
        .setTitle(truncate(query, 256)),
    ],
    components: [new ActionRowBuilder().addComponents(menu)],
  });
  return new Promise((resolve) => {
    const collector = message.createMessageComponentCollector({ time: 60_000 });
    let picked = null;
    collector.on("collect", async (press) => {
      try {
        if (press.user.id !== interaction.user.id) {
          await press.reply({ embeds: [problem("Only the person who searched can pick a song.")], flags: MessageFlags.Ephemeral });
          return;
        }
        picked = songs[Number(press.values[0])];
        await press.update({ embeds: [note(`🔎 Loading ${bold(picked.name)}...`)], components: [] });
      } catch (error) {
        console.error("[music] Song menu failed:", error.message);
      }
      if (picked) collector.stop();
    });
    collector.on("end", async () => {
      if (!picked) await refuse(interaction, "You did not pick a song in time. Run the command again to search.").catch(() => {});
      resolve(picked);
    });
  });
}

/** Songs of the server's own library come first. */
async function searchSongs(guildId, query, username) {
  const [own, others] = await Promise.allSettled([library.search(guildId, query, username), resolver.search(query, 10, username)]);
  if (own.status === "rejected") console.error("[library]", own.reason.message);
  const songs = own.value ?? [];
  if (others.status === "rejected" && !songs.length) throw others.reason;
  return [...songs.slice(0, 5), ...(others.value ?? [])].slice(0, 10);
}

module.exports = {
  name: "play",
  description: "Plays a song, a playlist, an audio file or a radio station",
  options: [
    {
      name: "song",
      description: "Name of a song, or a link: YouTube, Spotify, SoundCloud, Bandcamp, Mixcloud or an audio file",
      type: ApplicationCommandOptionType.String,
    },
    {
      name: "file",
      description: "An audio file from your device, such as an MP3",
      type: ApplicationCommandOptionType.Attachment,
    },
    {
      name: "radio",
      description: "Name of a radio station, or a genre such as jazz or lofi",
      type: ApplicationCommandOptionType.String,
      maxLength: 100,
    },
  ],
  run: async (client, interaction) => {
    if (!(await requireVoice(client, interaction))) return;
    const { username } = interaction.user;
    const query = interaction.options.getString("song")?.trim();
    const file = interaction.options.getAttachment("file");
    const station = interaction.options.getString("radio")?.trim();
    if ([query, file, station].filter(Boolean).length !== 1) {
      return refuse(interaction, "Please fill in one of these: a song, a file or a radio station.");
    }
    try {
      if (!file) await answer(interaction, "🔎 Searching...");
      let result = null;
      if (file) {
        if (!isAudioFile(file.name)) return refuse(interaction, "That is not an audio file that I can play. Try an MP3, M4A, WAV, FLAC or OGG file.");
        result = resolver.fromFile(file.url, username, file.name);
      } else if (query) {
        result = await resolver.resolve(query, username);
      }
      if (!result) {
        const songs = station ? await searchStations(station, 10, username) : await searchSongs(interaction.guildId, query, username);
        if (!songs.length) return refuse(interaction, station ? "I found no radio stations for that search." : "I found no songs for that search.");
        const song = await choose(interaction, station ?? query, songs);
        if (!song) return;
        // The member may have left or moved while choosing.
        if (!(await requireVoice(client, interaction))) return;
        result = { songs: [song] };
      }
      await client.player.enqueue(interaction, result);
    } catch (error) {
      await reportError(interaction, error);
    }
  },
};
