const { ApplicationCommandOptionType } = require("discord.js");
const { purge } = require("../../classes/purge");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "advpurge",
  description: "Advance Purge With User Number Deleted Messages",
  permission: "Administrator",
  options: [
    {
      name: "messages",
      description: "Enter a number of messages to clear(up to 300 messages)",
      type: ApplicationCommandOptionType.Integer,
      minValue: 1,
      maxValue: 300,
      required: true,
    },
  ],
  run: async (client, interaction) => {
    const { channel } = interaction;
    const deleted = await purge(channel, interaction.options.getInteger("messages"), { before: interaction.id });
    const counts = new Map();
    for (const message of deleted) {
      const name = message.author?.username ?? "Unknown";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const lines = [...counts].map(([name, count]) => `**${name}** : ${count}`);
    await interaction.followUp({
      content: truncate(`${deleted.length} message${deleted.length === 1 ? " was" : "s were"} removed!\n\n${lines.join("\n")}`, 2000),
      allowedMentions: { parse: [] },
    });
  },
};
