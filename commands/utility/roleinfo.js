const { roleEmbed } = require("../../classes/info");

module.exports = {
  name: "roleinfo",
  description: "Returns the information of a role(perms,time created at, etc.)",
  usage: "<@role>",
  async execute(message, args) {
    const role = message.mentions.roles.first() ?? message.guild.roles.cache.get(args[0]);
    if (!role) return message.reply("Provide a role!");
    return message.channel.send({ embeds: [roleEmbed(role)] });
  },
};
