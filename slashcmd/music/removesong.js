const { ApplicationCommandOptionType } = require("discord.js");
const { requireQueue } = require("../../classes/music/helpers");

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
    if (number > queue.songs.length) return interaction.followUp(`Index ${number} is out of range`);
    const song = queue.remove(number - 1);
    await interaction.followUp(`Removed Song ${song.name} from queue`);
  },
};
