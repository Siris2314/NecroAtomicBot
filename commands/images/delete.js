const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");

module.exports = {
  name: "delete",
  description: "Delete User Meme",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.send({ files: [{ attachment: await Canvas.delete(await avatarFile(user)), name: "delete.png" }] });
  },
};
