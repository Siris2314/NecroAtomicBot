const { ApplicationCommandOptionType } = require("discord.js");
const { answer, requireQueue } = require("../../classes/music/helpers");

const ANSWERS = ["➡️ Loop is off.", "🔂 Repeating the current song.", "🔁 Repeating the whole queue."];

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
    await answer(interaction, ANSWERS[mode]);
  },
};
