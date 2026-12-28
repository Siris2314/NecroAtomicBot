const { queuePages } = require("../../classes/music/embeds");
const { requireQueue, controls } = require("../../classes/music/helpers");
const paginate = require("../../classes/paginator");

module.exports = {
  name: "queue",
  description: "Returns Queue of Music In Current Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    // The buttons go away with the music.
    await paginate(interaction, queuePages(queue), { extra: () => (queue.nowPlaying ? [controls(queue)] : []) });
  },
};
