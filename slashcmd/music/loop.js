const { ApplicationCommandOptionType } = require("discord.js");
const { requireQueue } = require("../../classes/music/helpers");

const NAMES = ["off", "Song", "Queue"];

module.exports = {
  name: "loop",
  description: "Loops Song/Queue",
  options: [
    {
      name: "choice",
      description: "Loop Choice(Single Song/Queue)",
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: "off", value: "0" },
        { name: "song", value: "1" },
        { name: "queue", value: "2" },
      ],
    },
  ],
  run: async (client, interaction) => {
    const queue = await requireQueue(client, interaction);
    if (!queue) return;
    const mode = Number(interaction.options.getString("choice"));
    queue.setRepeatMode(mode);
    await interaction.followUp(`Repeat Mode set to ${NAMES[mode]}`);
  },
};
