const { ApplicationCommandOptionType } = require("discord.js");
const { bold } = require("../../classes/music/embeds");
const { answer, refuse, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "removesong",
  description: "Remove Song Depending on Queue Index(Number)",
  options: [
    {
      name: "number",
      description: "Song number to be removed",
      type: ApplicationCommandOptionType.Integer,
      required: true,
      minValue: 1,
    },
  ],
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const number = interaction.options.getInteger("number");
    if (number > queue.songs.length) return refuse(interaction, `There is no song number ${number}. The queue has ${queue.songs.length}.`);
    const song = queue.remove(number - 1);
    await answer(interaction, `🗑️ Removed ${bold(song.name)} from the queue`);
  },
};
