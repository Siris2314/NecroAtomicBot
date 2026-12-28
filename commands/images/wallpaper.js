const { EmbedBuilder } = require("discord.js");
const { searchImages } = require("../../classes/lookup");
const { random } = require("../../classes/util");

module.exports = {
  name: "wallpaper",
  description: "Returns a wallpaper",
  usage: "<topic>",
  async execute(message, args) {
    const query = args.join(" ");
    if (!query) return message.channel.send("Please provide query to search for");
    const images = await searchImages(`${query} wallpaper`);
    if (!images.length) return message.channel.send("No wallpaper found");
    return message.channel.send({
      embeds: [new EmbedBuilder().setTitle("Here is your wallpaper").setImage(random(images)).setColor("#000488").setTimestamp()],
    });
  },
};
