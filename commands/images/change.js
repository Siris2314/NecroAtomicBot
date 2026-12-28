const { Canvas } = require("canvacord");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "change",
  description: "change my mind meme",
  usage: "<text>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please send some text to meme");
    const image = await Canvas.changemymind(truncate(args.join(" "), 200));
    return message.channel.send({ files: [{ attachment: image, name: "cmm.png" }] });
  },
};
