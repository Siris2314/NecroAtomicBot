const { EmbedBuilder } = require("discord.js");
const { colorify } = require("../../classes/memes");
const { parseColor } = require("../../classes/util");

module.exports = {
  name: "colorify",
  description: "Paints an avatar in one color",
  usage: "[@user] <color>",
  async execute(message, args) {
    const user = message.mentions.users.first() ?? message.author;
    const hex = parseColor(args.filter((arg) => !arg.startsWith("<@")).join(" "));
    if (!hex) {
      return message.reply("Please provide the color with which you want to colorify the avatar! Example: `colorify @user red` or `colorify #ff0000`");
    }
    return message.channel.send({
      embeds: [
        new EmbedBuilder().setTitle(`Colored Picture Of ${user.username}`).setImage("attachment://color.png").setColor(/** @type {any} */ (hex)),
      ],
      files: [{ attachment: await colorify(user, hex), name: "color.png" }],
    });
  },
};
