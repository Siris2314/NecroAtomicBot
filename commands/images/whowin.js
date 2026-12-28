const { whoWouldWin } = require("../../classes/memes");

module.exports = {
  name: "whowin",
  description: "Who would win command",
  usage: "<@user> [@user]",
  async execute(message) {
    const users = [...message.mentions.users.values()];
    if (!users.length) return message.channel.send("Please provide two users to put on the poster");
    const [first, second] = users.length > 1 ? users : [message.author, users[0]];
    return message.channel.send({ files: [{ attachment: await whoWouldWin(first, second), name: "whowouldwin.png" }] });
  },
};
