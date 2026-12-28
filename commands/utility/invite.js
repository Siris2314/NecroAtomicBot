const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  name: "invite",
  description: "gives you invite",
  usage: "create",
  async execute(message, args) {
    if (args[0] !== "create") return message.channel.send("This command was not used correctly. Use `invite create`.");
    if (!message.channel.permissionsFor(message.member).has(PermissionFlagsBits.CreateInstantInvite)) return message.channel.send("Perms Denied");
    const channel = message.channel.isThread() ? message.channel.parent : message.channel;
    const invite = await channel.createInvite({ unique: true });
    return message.channel.send({
      embeds: [
        new EmbedBuilder().setTitle(`${message.author.username}'s Invite`).setThumbnail(message.guild.iconURL()).setDescription(invite.url),
      ],
    });
  },
};
