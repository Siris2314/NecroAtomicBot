const { ApplicationCommandOptionType } = require("discord.js");
const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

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
    if (index === 1) return refuse(interaction, "That song is already playing.");
    if (index > queue.songs.length) return refuse(interaction, `There is no song number ${index}. The queue has ${queue.songs.length}.`);
    queue.skip(index - 1);
    await answer(interaction, `⏭️ Jumped to ${bold(queue.nowPlaying.name)}`);
  },
};
