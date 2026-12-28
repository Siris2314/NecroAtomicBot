const { EmbedBuilder, Events } = require("discord.js");
const { pings } = require("../classes/pings");
const { truncate } = require("../classes/util");

module.exports = {
  name: Events.MessageDelete,
  async execute(client, message) {
    if (message.partial || !message.guild || message.author.bot) return;
    client.snipes.set(message.channel.id, {
      content: message.content,
      author: message.author,
      image: message.attachments.first()?.proxyURL ?? null,
    });

    if (!pings.delete(message.id)) return;
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Ghost Ping Detected")
          .addFields(
            { name: "Author", value: message.author.username },
            { name: "Content", value: truncate(message.content, 1024) }
          )
          .setColor("Random")
          .setFooter({ text: message.author.username, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
