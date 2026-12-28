const { problem } = require("../../classes/moderation");
const { mute } = require("../../classes/mutes");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "mute",
  description: "mutes users",
  usage: "@user",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    const error = problem(message.member, member, "mute");
    if (error) return message.channel.send(error);
    const done = await mute(member);
    await message.channel.send(done ? `${member.displayName} is now muted.` : `${member.displayName} has already been muted.`);
  },
};
