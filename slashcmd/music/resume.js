const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "resume",
  description: "Resumes Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (!queue.paused) return interaction.followUp("The music is already playing");
    queue.setPaused(false);
    await interaction.followUp(`Resumed Music in <#${queue.channelId}>`);
  },
};
