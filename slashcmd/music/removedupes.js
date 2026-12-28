const { count } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "removedupes",
  description: "Removes Duplicate Songs From a Queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return refuse(interaction, "There is only one song in the queue.");
    const before = queue.songs.length;
    const seen = new Set();
    queue.songs = queue.songs.filter((song) => {
      const key = song.url ?? song.name;
      return !seen.has(key) && seen.add(key);
    });
    const removed = before - queue.songs.length;
    await answer(interaction, removed ? `🧹 Removed ${count(removed)} that ${removed === 1 ? "was" : "were"} in the queue twice.` : "There are no duplicates in the queue.");
  },
};
