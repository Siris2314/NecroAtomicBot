const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/queueSchema");

module.exports = {
  name: "listqueue",
  description: "Lists all saved queues",
  run: async (client, interaction) => {
    const queues = await Schema.find({ Guild: interaction.guildId }).lean();
    if (!queues.length) return interaction.followUp("There are no saved queues in this server");
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle(`List of Saved Queues in ${interaction.guild.name}`)
          .setDescription(queues.map(({ Name, Queue }) => `Queue Name: ${Name}, Length: ${Queue.length}`).join("\n"))
          .setColor(client.color.aquamarine),
      ],
    });
  },
};
