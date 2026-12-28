const Warnings = require("../../schemas/warn");
const { findUser } = require("../../classes/target");

module.exports = {
  name: "clearwarn",
  description: "Removes all of the users warnings",
  usage: "@user",
  permission: "Administrator",
  async execute(message, args, client) {
    const user = await findUser(message, args[0]);
    if (!user) return message.channel.send("Member not found");
    const { deletedCount } = await Warnings.deleteMany({ userId: user.id, guildId: message.guild.id });
    await message.channel.send(deletedCount ? `Cleared ${user.tag}'s warnings` : `${user.tag} has no warnings`);
  },
};
