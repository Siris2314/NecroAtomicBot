const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/queueSchema");
const { bold, count, safe } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

const MAX_SONGS = 30;
const MAX_QUEUES = 10;

module.exports = {
  name: "savequeue",
  description: "Saves Current Server Queue(Max 30 Songs and Max 10 Queues)",
  options: [
    {
      name: "name",
      description: "Name of the Queue to Save",
      type: ApplicationCommandOptionType.String,
      required: true,
      maxLength: 50,
    },
  ],
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const name = interaction.options.getString("name");
    if (queue.songs.length === 1) return refuse(interaction, "Add at least two songs before you save the queue.");
    if (queue.songs.length > MAX_SONGS) return refuse(interaction, `This queue is too long to save. The limit is ${MAX_SONGS} songs.`);

    const key = { Guild: interaction.guildId, Name: name };
    const others = await Schema.countDocuments({ Guild: interaction.guildId, Name: { $ne: name } });
    if (others >= MAX_QUEUES) return refuse(interaction, `This server already has ${MAX_QUEUES} saved queues.`);

    await Schema.deleteMany(key);
    await Schema.create({ ...key, Queue: queue.songs.map(({ requestedBy, ...song }) => song) });
    await answer(interaction, `💾 Saved ${bold(name)} with ${count(queue.songs.length)}. Play it again with \`/loadqueue\` and the name ${safe(name, 50)}.`);
  },
};
