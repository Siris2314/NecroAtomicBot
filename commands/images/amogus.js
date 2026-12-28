const { crewmate } = require("../../classes/memes");

module.exports = {
  name: "amogus",
  description: "Amogus command",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.send({ files: [{ attachment: await crewmate(user), name: "amogus.png" }] });
  },
};
