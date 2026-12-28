const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { requireVoice, reportError } = require("../../classes/music/helpers");
const { isAudioFile } = require("../../classes/music/direct");
const { searchStations } = require("../../classes/music/radio");
const resolver = require("../../classes/music/resolver");
const { truncate } = require("../../classes/util");

/** Shows the matches and waits for the member to type a number. */
async function choose(interaction, query, songs) {
  await interaction.followUp({
    embeds: [
      new EmbedBuilder()
        .setTitle(truncate(`Top searches for ${query}, please type in a number for me to play`, 256))
        .setDescription(songs.map((song, id) => `**${id + 1}**. ${truncate(song.name, 150)} - \`${song.duration}\``).join("\n"))
        .setColor("#F0EAD6"),
    ],
  });
  const answers = await interaction.channel.awaitMessages({
    filter: (message) => message.author.id === interaction.user.id && /^\d+$/.test(message.content.trim()),
    max: 1,
    time: 60_000,
  });
  const answer = answers.first();
  if (!answer) {
    await interaction.followUp("Timed out, please run the command again to pick a song.");
    return null;
  }
  const song = songs[Number(answer.content) - 1];
  if (!song) await interaction.followUp(`Please pick a number from 1 to ${songs.length} next time.`);
  return song ?? null;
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
      return interaction.followUp("Please fill in one of these: a song, a file or a radio station.");
    }
    try {
      let result = null;
      if (file) {
        if (!isAudioFile(file.name)) return interaction.followUp("That is not an audio file that I can play. Try an MP3, M4A, WAV, FLAC or OGG file.");
        result = resolver.fromFile(file.url, username, file.name);
      } else if (query) {
        result = await resolver.resolve(query, username);
      }
      if (result) {
        await interaction.followUp(result.playlist ? "Queueing your playlist......" : "Queueing your song......");
      } else {
        const songs = station ? await searchStations(station, 10, username) : await resolver.search(query, 10, username);
        if (!songs.length) return interaction.followUp(station ? "I found no radio stations for that search." : "I found no songs for that search.");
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
