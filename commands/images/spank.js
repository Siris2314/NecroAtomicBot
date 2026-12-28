const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");

module.exports = {
  name: "spank",
  description: "Make a picture spanked",
  usage: "<@user>",
  async execute(message) {
    const target = message.mentions.users.first();
    if (!target) return message.channel.send("Please mention the user to spank");
    const image = await Canvas.spank(await avatarFile(message.author), await avatarFile(target));
    return message.channel.send({ files: [{ attachment: image, name: "spank.png" }] });
  },
};
