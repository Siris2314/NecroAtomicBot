const { formatDuration } = require("../../classes/util");

module.exports = {
  name: "uptime",
  description: "Returns Bot Uptime",
  async execute(message, args, client) {
    await client.embed(message, { title: "Uptime of NecroAtomic Bot", description: formatDuration(client.uptime), color: "Random" });
  },
};
