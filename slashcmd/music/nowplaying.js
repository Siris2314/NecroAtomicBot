const { nowPlayingCard } = require("../../classes/music/embeds");
const { requireQueue, controls } = require("../../classes/music/helpers");

module.exports = {
  name: "nowplaying",
  description: "Shows the current song playing",
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    await interaction.editReply({ embeds: [nowPlayingCard(queue, { progress: true })], components: [controls(queue)] });
  },
};
