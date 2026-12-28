const Warnings = require("../../schemas/warn");
const { findUser } = require("../../classes/target");

module.exports = {
  name: "removewarn",
  description: "Removes a users warning",
  usage: "<prefix> removewarn @user <number>",
  permission: "Administrator",
  async execute(message, args, client) {
    const user = await findUser(message, args[0]);
    if (!user) return message.channel.send("Member not found");
    const warnings = await Warnings.find({ userId: user.id, guildId: message.guild.id }).sort({ timestamp: 1 });
    if (!warnings.length) return message.channel.send("User does not have any warns");
    const warning = warnings[Number(args[1]) - 1];
    if (!warning) return message.channel.send(`Please give the number of the warning, from 1 to ${warnings.length}`);
    await warning.deleteOne();
    await message.channel.send(`Warning number ${args[1]} deleted`);
  },
};
