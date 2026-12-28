const { EmbedBuilder } = require("discord.js");
const { problem } = require("../../classes/moderation");
const { findMember } = require("../../classes/target");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "ban",
  description: "Bans members from server",
  usage: "@user [reason]",
  permission: "BanMembers",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    if (!member) return message.channel.send("Please specify a member to ban");
    const error = problem(message.member, member, "ban");
    if (error) return message.channel.send(error);
    const reason = args.slice(1).join(" ") || "No Reason";
    await member.ban({ reason });
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`User banned`)
          .setDescription(member.user.username)
          .addFields({ name: "Reason", value: truncate(reason, 1024) })
          .setTimestamp()
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() }),
      ],
    });
  },
};
