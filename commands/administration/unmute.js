const { unmute } = require("../../classes/mutes");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "unmute",
  description: "unmutes users",
  usage: "@user",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    if (!member) return message.channel.send("Member is not found.");
    const done = await unmute(message.guild, member.id);
    await message.channel.send(done ? `${member.displayName} has been unmuted` : "Member is not muted");
  },
};
