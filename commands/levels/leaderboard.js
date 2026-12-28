const { EmbedBuilder } = require("discord.js");
const { fetchLeaderboard } = require("../../classes/levels");

module.exports = {
  name: "leaderboard",
  description: "Returns the top ten level leaderboard",
  async execute(message, args, client) {
    const top = await fetchLeaderboard(message.guild.id, 10);
    if (!top.length) return message.channel.send("Nobody is in current leaderboard");
    const users = await Promise.all(top.map((entry) => client.users.fetch(entry.userID).catch(() => null)));
    const lines = top.map(
      (entry, i) => `**${i + 1}. ${users[i]?.username ?? "Unknown user"}**\n**Level: ${entry.level}**\nXP: ${entry.xp.toLocaleString("en-US")}`
    );
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor("Random")
          .setTitle(`Leaderboard for ${message.guild.name}`)
          .setThumbnail(message.guild.iconURL())
          .setDescription(lines.join("\n\n")),
      ],
    });
  },
};
