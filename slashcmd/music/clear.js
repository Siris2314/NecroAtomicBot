const { count } = require("../../classes/music/embeds");
const { answer, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "clear",
  description: "Clears Queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const removed = queue.songs.length - 1;
    queue.clearQueue();
    await answer(interaction, removed ? `🧹 Removed ${count(removed)} from the queue. The current song keeps playing.` : "The queue is already empty.");
  },
};
