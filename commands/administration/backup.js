const { EmbedBuilder } = require("discord.js");
const { handleBackup } = require("../../classes/backups");

module.exports = {
  name: "backup",
  description: "General backup command",
  usage: "<prefix> backup create, or <prefix> backup load/info/delete <backup id>",
  async execute(message, args, client) {
    const command = args[0]?.toLowerCase();
    if (!["create", "load", "info", "delete"].includes(command)) {
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor("Red").setTitle("Incorrect Usage").setDescription("Back Up System Options: Create, Load, Info, and Delete")],
      });
    }
    return handleBackup(message, command, args[1]);
  },
};
