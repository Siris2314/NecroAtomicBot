const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "skip",
  description: "Skip Music In a Channel",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    if (queue.songs.length === 1) return interaction.followUp("Cannot Skip with only one song in queue");
    queue.skip();
    await interaction.followUp(`Now Playing: ${queue.nowPlaying.name}`);
  },
};
