const { changeMyMind } = require("../../classes/memes");
const { pictureText, truncate } = require("../../classes/util");

module.exports = {
  name: "change",
  description: "change my mind meme",
  usage: "<text>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please send some text to meme");
    const image = await changeMyMind(truncate(pictureText(message, args), 200));
    return message.channel.send({ files: [{ attachment: image, name: "cmm.png" }] });
  },
};
