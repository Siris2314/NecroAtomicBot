const ms = require("ms");
const { problem } = require("../../classes/moderation");
const { mute } = require("../../classes/mutes");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "tempmute",
  description: "mutes users for a certain duration",
  usage: "<prefix> tempmute @user <time>",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    const error = problem(message.member, member, "mute");
    if (error) return message.channel.send(error);
    const duration = args[1] ? ms(args[1]) : undefined;
    if (!(duration > 0)) return message.channel.send("Please specify a time, such as 10m or 1h");
    const done = await mute(member, { duration, channelId: message.channel.id });
    await message.channel.send(
      done ? `${member.displayName} is now muted for ${ms(duration, { long: true })}` : `${member.displayName} has already been muted.`
    );
  },
};
