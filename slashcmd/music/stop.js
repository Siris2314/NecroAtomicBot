const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "stop",
  description: "Stops and Clears Queue in a channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const { channelId } = queue;
    queue.stop();
    await interaction.followUp(`Stopped Music and Disconnected from <#${channelId}>`);
  },
};
