const Schema = require("../../schemas/nsfw");

module.exports = {
  name: "setnsfw",
  description: "Enables anti nsfw system in server mode",
  usage: "<prefix> setnsfw on/off",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Server: message.guild.id };
    const option = args[0]?.toLowerCase();
    const send = (title, description) =>
      client.embed(message, {
        title, description, color: client.color.invis, thumbnail: { url: message.guild.iconURL() }, timestamp: Date.now(),
      });
    if (option === "on") {
      if (await Schema.exists(key)) return message.channel.send("Anti NSFW System was already enabled");
      await Schema.create(key);
      return send(":white_check_mark: Anti-NSFW Enabled", `${message.author.username} has enabled ANTI-NSFW in the server`);
    }
    if (option === "off") {
      const { deletedCount } = await Schema.deleteMany(key);
      if (!deletedCount) return message.channel.send("Anti NSFW was never enabled");
      return send(":x: Anti-NSFW Disabled", `${message.author.username} has disabled ANTI-NSFW in the server`);
    }
    return send(option ? ":x: Incorrect options" : "No Option Provided", "Please provide an option either on or off");
  },
};
