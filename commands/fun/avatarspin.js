const { spinningAvatar } = require("../../classes/memes");

module.exports = {
  name: "avatarspin",
  description: "Returns spinning GIF of a mentioned user avatar",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.sendTyping();
    await message.channel.send({ files: [{ attachment: await spinningAvatar(user), name: "spin-avatar.gif" }] });
  },
};
