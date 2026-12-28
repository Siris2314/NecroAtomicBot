const { EmbedBuilder } = require("discord.js");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "vcunban",
  description: "Unbans members from connecting to VC",
  usage: "@user",
  permission: "ManageRoles",
  async execute(message, args, client) {
    const target = await findMember(message, args[0]);
    if (!target) return message.reply("Please tell me the member who should not be prevented from joining the vc");
    if (target.id === message.author.id) return message.reply("You cannot unantivc yourself!");
    const role = message.guild.roles.cache.find((candidate) => candidate.name.toLowerCase() === "antivc");
    if (!role || !target.roles.cache.has(role.id)) return message.reply(`${target} was not prevented from joining the vc in the first place.`);
    await target.roles.remove(role);
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Member unbanned from VC")
          .setDescription(`${target.displayName} is now able to connect to VC`)
          .setThumbnail(target.user.displayAvatarURL())
          .setColor("Random")
          .setFooter({ text: message.author.username, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
