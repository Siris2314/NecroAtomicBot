const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "clear",
  description: "Clears Queue",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    queue.clearQueue();
    await interaction.followUp("Queue Has Been Cleared");
  },
};
