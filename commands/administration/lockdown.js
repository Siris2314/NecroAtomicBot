const { PermissionsBitField } = require("discord.js");

module.exports = {
  name: "lockdown",
  description: "locks down server(admin only)",
  usage: "<prefix> lockdown true, or <prefix> lockdown false",
  permission: "Administrator",
  async execute(message, args, client) {
    const query = args[0]?.toLowerCase();
    if (query !== "true" && query !== "false") return message.channel.send("Please use `lockdown true` to lock the server or `lockdown false` to unlock it");
    const { everyone } = message.guild.roles;
    const permissions = new PermissionsBitField(everyone.permissions);
    if (query === "true") permissions.remove("SendMessages");
    else permissions.add("SendMessages");
    await everyone.setPermissions(permissions);
    await message.channel.send(query === "true" ? "Server is now locked" : "Server is unlocked");
  },
};
