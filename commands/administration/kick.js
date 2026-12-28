const { EmbedBuilder } = require("discord.js");
const { problem } = require("../../classes/moderation");
const { findMember } = require("../../classes/target");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "kick",
  description: "kicks members from server",
  usage: "@user [reason]",
  permission: "KickMembers",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    if (!member) return message.channel.send("Please specify a member to kick");
    const error = problem(message.member, member, "kick");
    if (error) return message.channel.send(error);
    const reason = args.slice(1).join(" ") || "No Reason";
    await member.kick(reason);
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("User Kicked")
          .setDescription(member.user.username)
          .addFields({ name: "Reason", value: truncate(reason, 1024) })
          .setTimestamp()
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() }),
      ],
    });
  },
};
