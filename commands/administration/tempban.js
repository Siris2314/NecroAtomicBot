const { EmbedBuilder } = require("discord.js");
const ms = require("ms");
const { problem, notify } = require("../../classes/moderation");
const { setTimer } = require("../../classes/mutes");
const { findMember } = require("../../classes/target");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "tempban",
  description: "Ban someone for a period of time",
  usage: "<prefix> tempban @user <time> <reason>",
  permission: "BanMembers",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    if (!member) return message.channel.send("You need to specify a user ``@user``");
    const error = problem(message.member, member, "ban");
    if (error) return message.channel.send(error);
    const duration = args[1] ? ms(args[1]) : undefined;
    if (!(duration > 0)) return message.channel.send("Please give a time after the user, such as 1h or 7d");
    const reason = args.slice(2).join(" ");
    if (!reason) return message.channel.send("You need to give a reason!");

    const embed = (title) =>
      new EmbedBuilder()
        .setTitle(title)
        .setColor("#854ae3")
        .addFields(
          { name: "User:", value: member.user.username },
          { name: "Reason:", value: truncate(reason, 1024) },
          { name: "Time", value: ms(duration, { long: true }) },
          { name: "Moderator:", value: message.author.username }
        );
    await notify(member, { embeds: [embed(`You have been banned from ${truncate(message.guild.name, 200)}!`)] });
    await member.ban({ reason });
    await setTimer(member, message.channel.id, "unban", duration);
    await message.channel.send({ embeds: [embed("Action: Tempban")] });
  },
};
