const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "youtrash",
  description: "Youtube Meme Command",
  usage: "<comment>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please provide the text of the comment");
    const image = await Canvas.youtube({
      username: message.author.username, content: truncate(args.join(" "), 100), avatar: await avatarFile(message.author), dark: true,
    });
    return message.channel.send({ files: [{ attachment: image, name: "youtube.png" }] });
  },
};
