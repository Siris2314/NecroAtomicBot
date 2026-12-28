const { tweet } = require("../../classes/memes");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "twmeme",
  description: "Twitter Meme Command",
  usage: "<text>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please provide the text of the tweet");
    return message.channel.send({ files: [{ attachment: await tweet(message.author, truncate(args.join(" "), 280)), name: "tweet.png" }] });
  },
};
