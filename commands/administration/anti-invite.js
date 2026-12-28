const Schema = require("../../schemas/anti-invite");

module.exports = {
  name: "anti-invite",
  description: "Sets Anti Invite System for Server",
  usage: "<prefix> anti-invite enable/disable",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Server: message.guild.id };
    const option = args[0]?.toLowerCase();
    if (option === "enable") {
      if (await Schema.exists(key)) return message.channel.send("Server already has anti-invite on");
      await Schema.create(key);
      return message.channel.send(`Anti-Invite has been turned on in ${message.guild.name}`);
    }
    if (option === "disable") {
      const { deletedCount } = await Schema.deleteMany(key);
      return message.channel.send(deletedCount ? `Anti-Invite has been turned off in ${message.guild.name}` : "Server does not have anti-invite on");
    }
    return message.channel.send("Invalid Option, Please use enable or disable");
  },
};
