const { EmbedBuilder } = require("discord.js");
const { PERMISSIONS, permissionName } = require("../../classes/info");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "perms",
  description: "View your server and channel perms!",
  usage: "[@user]",
  async execute(message, args) {
    const member = args[0] ? await findMember(message, args[0]) : message.member;
    if (!member) return message.channel.send("❌ User not found.");
    const inChannel = message.channel.permissionsFor(member);
    const mark = (has) => (has ? "✅" : "❌");
    const rows = PERMISSIONS.map((key) => ` ${mark(member.permissions.has(key))} | ${mark(inChannel.has(key))} | ${permissionName(key)}`);
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(member.displayColor || "Grey")
          .setTitle(`${member.displayName}'s Permissions`)
          .setDescription(
            ["♨️ - This Server", "#️⃣ - The Current Channel", "```properties", " ♨️ | #️⃣ | Permission", "=".repeat(40), ...rows, "```"].join("\n")
          ),
      ],
    });
  },
};
