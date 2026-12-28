const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "resume",
  description: "Resumes Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (!queue.paused) return refuse(interaction, "The music is already playing.");
    queue.setPaused(false);
    await answer(interaction, `▶️ Resumed ${bold(queue.playing.name)}`);
  },
};
