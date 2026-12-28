const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "removedupes",
  description: "Removes Duplicate Songs From a Queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return interaction.followUp("Cannot remove dupes from a 1 song queue");
    const before = queue.songs.length;
    const seen = new Set();
    queue.songs = queue.songs.filter((song) => {
      const key = song.url ?? song.name;
      return !seen.has(key) && seen.add(key);
    });
    await interaction.followUp(`Removed ${before - queue.songs.length} duplicate songs from your queue`);
  },
};
