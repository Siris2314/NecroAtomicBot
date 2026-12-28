const { Canvas } = require("canvacord");
const { avatarFile } = require("../../classes/canvas");

module.exports = {
  name: "trigger",
  description: "triggers a photo",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.send({ files: [{ attachment: await Canvas.trigger(await avatarFile(user)), name: "trigger.gif" }] });
  },
};
