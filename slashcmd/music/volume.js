const { ApplicationCommandOptionType } = require("discord.js");
const { answer, requireQueue } = require("../../classes/music/helpers");

module.exports = {
  name: "volume",
  description: "Changes Volume For Music",
  options: [
    {
      name: "volume",
      description: "New volume from 0 to 200 (100 is normal)",
      required: true,
      type: ApplicationCommandOptionType.Number,
      minValue: 0,
      maxValue: 200,
    },
  ],
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const volume = interaction.options.getNumber("volume");
    queue.setVolume(volume);
    await answer(interaction, `${volume ? "🔊" : "🔇"} Volume is now **${volume}**`);
  },
};
