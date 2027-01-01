const { youtubeComment } = require("../../classes/memes");
const { pictureText, truncate } = require("../../classes/util");

module.exports = {
  name: "youtrash",
  description: "Youtube Meme Command",
  usage: "<comment>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please provide the text of the comment");
    const image = await youtubeComment(message.author, truncate(pictureText(message, args), 300));
    return message.channel.send({ files: [{ attachment: image, name: "youtube.png" }] });
  },
};
