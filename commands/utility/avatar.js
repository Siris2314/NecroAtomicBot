const { EmbedBuilder } = require("discord.js");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "avatar",
  description: "Returns Avatar of User With and Without Pinging",
  usage: "[@user or name]",
  async execute(message, args) {
    const name = args.join(" ").toLowerCase();
    const { user } =
      (await findMember(message, args[0])) ??
      (name ? message.guild.members.cache.find((member) => [member.user.username, member.displayName].some((text) => text.toLowerCase().includes(name))) : null) ??
      message.member;
    const link = (label, options) => `[${label}](${user.displayAvatarURL(options)})`;
    const sizes = [1024, 2048, 4096].map((size) => link(size, { size }));
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${user.username}'s avatar`)
          .setDescription([link("png", { extension: "png" }), link("jpg", { extension: "jpg" }), link("webp"), ...sizes].join(" | "))
          .setImage(user.displayAvatarURL({ size: 4096 })),
      ],
    });
  },
};
