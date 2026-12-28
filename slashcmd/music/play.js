const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { requireVoice, reportError } = require("../../classes/music/helpers");
const resolver = require("../../classes/music/resolver");
const { truncate } = require("../../classes/util");

/** Shows the ten best matches and waits for the member to type a number. */
async function choose(interaction, query) {
  const songs = await resolver.search(query, 10, interaction.user.username);
  if (!songs.length) {
    await interaction.followUp("I found no songs for that search.");
    return null;
  }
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
  description: "Plays Music In a Channel",
  options: [
    {
      name: "song",
      description: "YouTube or Spotify link (song, album or playlist), or the name of a song",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],
  run: async (client, interaction) => {
    if (!(await requireVoice(client, interaction))) return;
    const query = interaction.options.getString("song");
    try {
      let result = await resolver.resolve(query, interaction.user.username);
      if (result) {
        await interaction.followUp(result.playlist ? "Queueing your playlist......" : "Queueing your song......");
      } else {
        const song = await choose(interaction, query);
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
