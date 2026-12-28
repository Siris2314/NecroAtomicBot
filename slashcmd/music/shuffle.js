const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "shuffle",
  description: "Shuffles songs in the queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return refuse(interaction, "There is only one song in the queue.");
    queue.shuffle();
    await answer(interaction, `🔀 Shuffled the queue. Up next: ${bold(queue.songs[1].name)}`);
  },
};
