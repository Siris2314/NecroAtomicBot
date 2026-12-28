const { ApplicationCommandOptionType } = require("discord.js");
const { requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "jump",
  description: "Jump to a specific song in the queue",
  options: [
    {
      name: "index",
      description: "The index of the song to jump to",
      type: ApplicationCommandOptionType.Integer,
      required: true,
      minValue: 1,
    },
  ],
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const index = interaction.options.getInteger("index");
    if (index === 1) return interaction.followUp("You are already playing the first song");
    if (index > queue.songs.length) return interaction.followUp(`Index ${index} is out of range`);
    queue.skip(index - 1);
    await interaction.followUp(`Now Playing: ${queue.nowPlaying.name}`);
  },
};
