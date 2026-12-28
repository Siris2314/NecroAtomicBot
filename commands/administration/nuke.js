const { EmbedBuilder } = require("discord.js");
const { confirm } = require("../../classes/moderation");

module.exports = {
  name: "nuke",
  description: "Nukes a channel",
  permission: "Administrator",
  async execute(message, args, client) {
    const { channel } = message;
    if (channel.isThread()) return channel.send("Threads cannot be nuked");
    const { confirmed } = await confirm(message, "Are you sure you want to nuke this channel? All its messages will be deleted.");
    if (!confirmed) return undefined;
    const copy = await channel.clone({ position: channel.rawPosition });
    await channel.delete(`Nuked by ${message.author.username}`);
    await copy.send({
      embeds: [
        new EmbedBuilder()
          .setColor("Red")
          .setTitle("💥 Nuked!")
          .setDescription("Channel has been nuked")
          .setFooter({ text: message.author.username })
          .setTimestamp(),
      ],
    });
  },
};
