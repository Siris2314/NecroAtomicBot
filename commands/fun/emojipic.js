const { emojiRows } = require("../../classes/memes");
const { chunk, parseCustomEmojis, unicodeEmojiUrl } = require("../../classes/util");

module.exports = {
  name: "emojipic",
  description: "Create a picture of an emoji",
  usage: "<emoji or image url>",
  async execute(message, args) {
    if (!args[0]) return message.channel.send(":warning: Need one argument. A custom emoji or image url.");
    const url = parseCustomEmojis(args[0])[0]?.url ?? (/^https?:\/\/\S+$/.test(args[0]) ? args[0] : unicodeEmojiUrl(args[0]));
    if (!url) return message.channel.send("Error. Only works with emojis and picture links.");
    let rows;
    try {
      rows = await emojiRows(url);
    } catch {
      return message.channel.send("Error. Could not read image.");
    }
    for (const part of chunk(rows, 10)) await message.channel.send(part.join("\n"));
    return undefined;
  },
};
