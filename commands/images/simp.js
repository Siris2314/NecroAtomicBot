const { simpCard } = require("../../classes/memes");

module.exports = {
  name: "simp",
  description: "Returns Simp Avatar Picture",
  usage: "[@user]",
  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.channel.send({ files: [{ attachment: await simpCard(user), name: "simp.png" }] });
  },
};
