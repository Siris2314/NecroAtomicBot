const { findUser } = require("../../classes/target");

module.exports = {
  name: "unban",
  description: "unbans members",
  usage: "<user id>",
  permission: "BanMembers",
  async execute(message, args, client) {
    const user = await findUser(message, args[0]);
    if (!user) return message.channel.send("Please send an id");
    const ban = await message.guild.bans.fetch(user.id).catch(() => null);
    if (!ban) return message.channel.send("User is not banned from server");
    await message.guild.bans.remove(user.id);
    await message.channel.send(`Unbanned user ${user.username}`);
  },
};
