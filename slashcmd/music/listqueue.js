const Schema = require("../../schemas/queueSchema");
const { bold, count, note } = require("../../classes/music/embeds");
const { answer, refuse } = require("../../classes/music/helpers");

module.exports = {
  name: "listqueue",
  description: "Lists all saved queues",
  run: async (client, interaction) => {
    const queues = await Schema.find({ Guild: interaction.guildId }).lean();
    if (!queues.length) return refuse(interaction, "This server has no saved queues. Save one with `/savequeue`.");
    await answer(
      interaction,
      note(queues.map(({ Name, Queue }) => `${bold(Name)} · ${count(Queue.length)}`).join("\n"))
        .setAuthor({ name: "💾 Saved queues" })
        .setFooter({ text: "Play one with /loadqueue" })
    );
  },
};
