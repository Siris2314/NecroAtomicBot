const { magik } = require("../../classes/memes");

module.exports = {
  name: "magikfy",
  description: "Magikfy user",
  usage: "<1-10> [@user]",
  async execute(message, args) {
    const user = message.mentions.users.first() ?? message.author;
    const intensity = Number(args.find((arg) => /^\d+$/.test(arg)));
    if (!(intensity >= 1 && intensity <= 10)) {
      return message.channel.send("Please enter an intensity of the image, ranging from 1-10");
    }
    return message.channel.send({ files: [{ attachment: await magik(user, intensity), name: "magik.png" }] });
  },
};
