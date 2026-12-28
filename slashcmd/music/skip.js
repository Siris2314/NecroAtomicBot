const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "skip",
  description: "Skip Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return refuse(interaction, "There is no other song in the queue. Use `/stop` to end the music.");
    const { name } = queue.playing;
    queue.skip();
    await answer(interaction, `⏭️ Skipped ${bold(name)}`);
  },
};
