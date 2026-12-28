const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "shuffle",
  description: "Shuffles songs in the queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return interaction.followUp("Cannot Shuffle with only one song in queue");
    queue.shuffle();
    await interaction.followUp(`Shuffled the queue. Next song: ${queue.songs[1].name}`);
  },
};
