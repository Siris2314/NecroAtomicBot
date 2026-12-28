const { EmbedBuilder } = require("discord.js");
const { truncate } = require("../../classes/util");

const block = (text) => `\`\`\`${truncate(text.replaceAll("`", "'"), 1000)}\`\`\``;

module.exports = {
  name: "reverse",
  description: "Reverses text",
  usage: "<text>",
  async execute(message, args) {
    const text = args.join(" ");
    if (!text) return message.channel.send("Please provide text to reverse");
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Word Reverse")
          .addFields({ name: "Original Text", value: block(text) }, { name: "Reversed Text", value: block([...text].reverse().join("")) })
          .setColor("Random")
          .setTimestamp(),
      ],
    });
  },
};
