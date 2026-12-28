const { EmbedBuilder } = require("discord.js");
const Warnings = require("../../schemas/warn");
const { problem, notify } = require("../../classes/moderation");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "warn",
  description: "warns users",
  usage: "@user [reason]",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    const error = problem(message.member, member, "warn");
    if (error) return message.channel.send(error);
    const reason = args.slice(1).join(" ") || "No reason";
    await Warnings.create({
      userId: member.id, guildId: message.guild.id, moderatorId: message.author.id, reason, timestamp: Date.now(),
    });
    await notify(member, `You have been warned in ${message.guild.name} for ${reason}`);
    await message.channel.send({
      embeds: [new EmbedBuilder().setDescription(`Warned ${member.user.tag} for ${reason}`).setColor("Random")],
    });
  },
};
