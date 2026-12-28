const { EmbedBuilder } = require("discord.js");
const { countMembers } = require("../../classes/info");
const { pie } = require("../../classes/memes");

module.exports = {
  name: "memberchart",
  description: "Shows a chart of the members in the server",
  run: async (client, interaction) => {
    const { bots, humans } = await countMembers(interaction.guild);
    const image = pie(`Members in ${interaction.guild.name}`, [
      { label: "Members", value: humans, color: "#c7f774" },
      { label: "Bots", value: bots, color: "#fc7878" },
    ]);
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle(`Member Distribution in ${interaction.guild.name}`)
          .setImage("attachment://chart.png")
          .setColor("#000000")
          .setDescription(`**Members: \`${humans}\` | Bots: \`${bots}\`**`),
      ],
      files: [{ attachment: image, name: "chart.png" }],
    });
  },
};
