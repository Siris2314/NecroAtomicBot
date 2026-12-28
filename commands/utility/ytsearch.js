const { videoEmbed } = require("../../classes/videos");

module.exports = {
  name: "ytsearch",
  description: "Search For Videos On YouTube",
  usage: "<query>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Provide a search for me to search YouTube!");
    await message.channel.sendTyping();
    const embed = await videoEmbed(args.join(" "));
    return message.channel.send(embed ? { embeds: [embed] } : "No videos found!");
  },
};
