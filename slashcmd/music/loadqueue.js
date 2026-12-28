const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/queueSchema");
const { requireVoice, reportError } = require("../../classes/music/helpers");
const resolver = require("../../classes/music/resolver");
const { chunk } = require("../../classes/util");

/** Queues saved by the old version only contain links. */
async function toSong(saved, requestedBy) {
  if (typeof saved !== "string") return { ...saved, requestedBy };
  const result = await resolver.resolve(saved, requestedBy).catch(() => null);
  return result?.songs[0] ?? null;
}

module.exports = {
  name: "loadqueue",
  description: "Loads the queue from the database",
  options: [
    {
      name: "name",
      description: "The name of the queue to load",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],
  run: async (client, interaction) => {
    if (!(await requireVoice(client, interaction))) return;
    const name = interaction.options.getString("name");
    const data = await Schema.findOne({ Guild: interaction.guildId, Name: name }).lean();
    if (!data) return interaction.followUp(`Queue with name ${name} not found`);
    try {
      const songs = [];
      for (const part of chunk(data.Queue, 5)) {
        songs.push(...(await Promise.all(part.map((saved) => toSong(saved, interaction.user.username)))).filter(Boolean));
      }
      if (!songs.length) return interaction.followUp(`None of the songs in ${name} are available any more`);
      await interaction.followUp(`Loaded queue ${name}`);
      await client.player.enqueue(interaction, { songs, playlist: { name, thumbnail: songs[0].thumbnail } });
    } catch (error) {
      await reportError(interaction, error);
    }
  },
};
