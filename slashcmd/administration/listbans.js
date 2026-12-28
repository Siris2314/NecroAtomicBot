const { EmbedBuilder } = require("discord.js");
const paginate = require("../../classes/paginator");
const { chunk } = require("../../classes/util");

const PAGE_SIZE = 25;

module.exports = {
  name: "listbans",
  description: "Returns List of Bans in a Server",
  permission: "BanMembers",
  run: async (client, interaction) => {
    const bans = [...(await interaction.guild.bans.fetch()).values()];
    if (!bans.length) return interaction.followUp("Nobody is banned in this server");
    const pages = chunk(bans, PAGE_SIZE).map((part, page) =>
      new EmbedBuilder()
        .setTitle(`Bans in ${interaction.guild.name}`)
        .setDescription(part.map(({ user }, index) => `${page * PAGE_SIZE + index + 1} **${user.username}** | (*${user.id}*)`).join("\n"))
        .setFooter({ text: `Amount: ${bans.length}` })
        .setTimestamp()
        .setColor("Random")
    );
    await paginate(interaction, pages);
  },
};
