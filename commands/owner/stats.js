const os = require("node:os");
const { EmbedBuilder, version } = require("discord.js");
const { formatDuration } = require("../../classes/util");

const megabytes = (bytes) => (bytes / 1024 / 1024).toFixed(2);

module.exports = {
  name: "stats",
  description: "Returns bot cpu/version stats",
  async execute(message, args, client) {
    const cpus = os.cpus();
    const fields = {
      Uptime: `\`${formatDuration(client.uptime)}\``,
      "Message Latency": `\`${Date.now() - message.createdTimestamp} MS\``,
      "Memory Used": `\`${megabytes(process.memoryUsage().rss)} / ${megabytes(os.totalmem())} MB\``,
      "Websocket Latency": `\`${client.ws.ping}MS\``,
      Users: `\`${client.users.cache.size.toLocaleString("en-US")} Users\``,
      "Created at": `\`${client.user.createdAt.toUTCString()}\``,
      Servers: `\`${client.guilds.cache.size.toLocaleString("en-US")} Servers\``,
      Channels: `\`${client.channels.cache.size.toLocaleString("en-US")} Channels\``,
      "Discord.js Version": `\`v${version}\``,
      "Node Version": `\`${process.version}\``,
      CPU: `\`\`\`${cpus[0]?.model.trim() || "Unknown"}\`\`\``,
      "Number of Cores": `\`\`\`${cpus.length || os.availableParallelism()}\`\`\``,
      "Dev Platform": `\`\`\`${os.platform()}\`\`\``,
    };
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`Technical Stats for ${client.user.username}`)
          .setColor("#2F3136")
          .addFields(Object.entries(fields).map(([name, value], i) => ({ name, value, inline: i === 0 })))
          .setThumbnail(client.user.displayAvatarURL()),
      ],
    });
  },
};
