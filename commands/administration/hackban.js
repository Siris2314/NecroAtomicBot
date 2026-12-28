const { EmbedBuilder } = require("discord.js");
const { problem } = require("../../classes/moderation");
const { findMember, findUser } = require("../../classes/target");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "hackban",
  description: "Ban members outside the server",
  usage: "<user id> [reason]",
  permission: "BanMembers",
  async execute(message, args, client) {
    const user = await findUser(message, args[0]);
    if (!user) return message.channel.send("Please provide ID of member to ban");
    const member = await findMember(message, user.id);
    const error = member && problem(message.member, member, "ban");
    if (error) return message.channel.send(error);
    const reason = args.slice(1).join(" ") || "No reason provided";
    await message.guild.members.ban(user, { reason });
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Outside of Server Ban")
          .setDescription(`${user.username} was successfully banned.`)
          .addFields(
            { name: "Moderator", value: message.author.username, inline: true },
            { name: "Member", value: user.username, inline: true },
            { name: "Reason", value: truncate(reason, 1024) }
          )
          .setColor("Random")
          .setThumbnail(user.displayAvatarURL())
          .setFooter({ text: message.author.username, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
