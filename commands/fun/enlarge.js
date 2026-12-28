const { EmbedBuilder } = require("discord.js");
const { parseCustomEmojis, unicodeEmojiUrl } = require("../../classes/util");

module.exports = {
  name: "enlarge",
  description: "enlarges images",
  usage: "<emoji>",
  async execute(message, args) {
    const [emoji] = args;
    if (!emoji) return message.channel.send("No emoji provided!");
    const url = parseCustomEmojis(emoji)[0]?.url ?? unicodeEmojiUrl(emoji);
    if (!url) return message.channel.send("Invalid emoji!");
    return message.channel.send({
      embeds: [new EmbedBuilder().setTitle(`Enlarged version of ${emoji}`.slice(0, 256)).setColor("#FFFF00").setImage(url)],
    });
  },
};
