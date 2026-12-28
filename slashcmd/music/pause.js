const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "pause",
  description: "Pauses Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.paused) return interaction.followUp("The music is already paused");
    queue.setPaused(true);
    await interaction.followUp(`Paused Music in <#${queue.channelId}>`);
  },
};
