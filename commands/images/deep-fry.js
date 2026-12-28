const { avatarURL } = require("../../classes/canvas");
const { deepFry } = require("../../classes/memes");

module.exports = {
  name: "deep",
  description: "deep frys image",
  usage: "[@user] (or a picture attached)",
  async execute(message) {
    const file = message.attachments.first();
    if (file && !file.contentType?.startsWith("image/")) return message.channel.send("Please provide an image");
    const source = file?.url ?? avatarURL(message.mentions.users.first() ?? message.author);
    return message.channel.send({ files: [{ attachment: await deepFry(source), name: "deep-fry.jpeg" }] });
  },
};
