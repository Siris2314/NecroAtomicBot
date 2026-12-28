const { EmbedBuilder } = require("discord.js");
const { connection } = require("mongoose");
const { formatDuration } = require("../../classes/util");

const DATABASE = ["🔴 Disconnected!", "🟢 Connected!", "🟠 Connecting!", "🟠 Disconnecting!"];

module.exports = {
  name: "status",
  description: "Displays the status of the bot and Database connection",
  run: async (client, interaction) => {
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor("Blurple")
          .setDescription(
            [
              "**Bot Status**",
              "**Client**: `🟢 Online!`",
              `**Database**: \`${DATABASE[connection.readyState] ?? "Unknown"}\``,
              `**Client Ping**: \`${client.ws.ping}ms\``,
              `**Message Ping**: \`${Date.now() - interaction.createdTimestamp}ms\``,
              `**Uptime**: ${formatDuration(client.uptime)}`,
            ].join("\n\n")
          ),
      ],
    });
  },
};
