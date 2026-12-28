const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");

module.exports = {
  name: "slap",
  description: "Make a picture slapped",
  usage: "<@user>",
  async execute(message) {
    const target = message.mentions.users.first();
    if (!target) return message.channel.send("Please mention the user to slap");
    const image = await Canvas.slap(await avatarFile(message.author), await avatarFile(target));
    return message.channel.send({ files: [{ attachment: image, name: "slap.png" }] });
  },
};
