const Guild = require("../../schemas/Guild");

module.exports = {
  name: "serverprefix",
  description: "Returns the server prefix",
  async execute(message, args, client) {
    const data = await Guild.findOne({ guildID: message.guild.id }).lean();
    await client.embed(message, {
      title: `Server Prefix for **${message.guild.name}**`,
      description: `Server Prefix: ***${data.prefix}***`,
      thumbnail: { url: message.guild.iconURL() },
      footer: { text: `Requested by - ${message.author.username}`, iconURL: message.author.displayAvatarURL() },
      timestamp: Date.now(),
    });
  },
};
