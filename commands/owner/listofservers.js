const { EmbedBuilder } = require("discord.js");
const paginate = require("../../classes/paginator");
const { chunk, isOwner } = require("../../classes/util");

module.exports = {
  name: "serverlist",
  description: "Displays the list of Servers!(Owner Only)",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Bot Owner Only!");
    const lines = [...client.guilds.cache.values()]
      .sort((a, b) => b.memberCount - a.memberCount)
      .map((guild, i) => `**${i + 1}** - ${guild.name} | ${guild.memberCount} Members\nID - ${guild.id}`);
    const pages = chunk(lines, 10).map((part) =>
      new EmbedBuilder()
        .setAuthor({ name: client.user.tag, iconURL: client.user.displayAvatarURL() })
        .setColor("#00FFFF")
        .setDescription(`Total Servers ${client.user.username} In - ${lines.length}\n\n${part.join("\n\n")}`)
    );
    return paginate(message, pages);
  },
};
