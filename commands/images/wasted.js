const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");

module.exports = {
  name: "wasted",
  description: "Make a picture wasted",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.send({ files: [{ attachment: await Canvas.wasted(await avatarFile(user)), name: "wasted.png" }] });
  },
};
