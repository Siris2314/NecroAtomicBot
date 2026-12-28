const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "pause",
  description: "Pauses Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.paused) return refuse(interaction, "The music is already paused.");
    queue.setPaused(true);
    await answer(interaction, `⏸️ Paused ${bold(queue.playing.name)}`);
  },
};
