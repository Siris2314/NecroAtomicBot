const Schema = require("../../schemas/ghostping");

module.exports = {
  name: "ghostping",
  description: "Enables GhostPing System",
  usage: "ghostping <on> or <off>",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Guild: message.guild.id };
    const option = args[0]?.toLowerCase();
    const send = (title, description) =>
      client.embed(message, {
        title,
        description,
        color: "Random",
        footer: { text: message.guild.name },
        timestamp: Date.now(),
        thumbnail: { url: message.guild.iconURL() },
      });
    if (option !== "on" && option !== "off") {
      return send(option ? "Not a valid option" : "No Option Provided", "Please provide an option, either on to enable or off to disable");
    }
    if (option === "on") {
      if (await Schema.exists(key)) return send("Ghost Ping System Already Enabled", "Nothing was changed");
      await Schema.create(key);
      return send("Ghost Ping System Enabled", `${message.author.username} has enabled the Ghost Ping System`);
    }
    const { deletedCount } = await Schema.deleteMany(key);
    if (!deletedCount) return send("Ghost Ping System Error", "Ghost Ping System was never enabled");
    return send("Ghost Ping System Disabled", `${message.author.username} has disabled the Ghost Ping System`);
  },
};
