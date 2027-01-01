const { oogway } = require("../../classes/memes");
const { pictureText, truncate } = require("../../classes/util");

module.exports = {
  name: "oogway",
  description: "The AllMighty is Here",
  usage: "<text>",
  async execute(message, args) {
    if (!args.length) return message.reply("Please provide text to display");
    return message.channel.send({ files: [{ attachment: oogway(truncate(pictureText(message, args), 300)), name: "oogway.png" }] });
  },
};
