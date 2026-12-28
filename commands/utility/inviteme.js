const { EmbedBuilder, OAuth2Scopes, PermissionFlagsBits } = require("discord.js");

module.exports = {
  name: "inviteme",
  description: "Creates an invite to invite NecroAtomicBot to other servers",
  async execute(message, args, client) {
    const url = client.generateInvite({
      scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands], permissions: [PermissionFlagsBits.Administrator],
    });
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Invite Me")
          .setDescription(`**[Click this to invite me](${url})**`)
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() })
          .setImage(client.user.displayAvatarURL({ size: 512 }))
          .setColor("#2F3136"),
      ],
    });
  },
};
