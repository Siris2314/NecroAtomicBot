const Guild = require("../../schemas/Guild");

module.exports = {
  name: "prefix",
  description: "Sets the prefix for this server.",
  usage: "<prefix> prefix <new prefix>",
  permission: "ManageGuild",
  async execute(message, args, client) {
    const key = { guildID: message.guild.id };
    const prefix = args[0];
    if (!prefix) {
      const data = await Guild.findOne(key).lean();
      return message.channel.send(`You must specify a prefix to set for this server! Your current server prefix is \`${data.prefix}\``);
    }
    if (prefix.length > 20) return message.channel.send("The prefix can have 20 characters at most");
    await Guild.updateOne(key, { $set: { prefix } });
    return message.channel.send(`Your server prefix has been updated to \`${prefix}\``);
  },
};
