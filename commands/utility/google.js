const { searchEmbed } = require("../../classes/lookup");

module.exports = {
  name: "google",
  description: "searches on google",
  usage: "<query>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please Enter a Query");
    const embed = await searchEmbed(args.join(" "));
    return message.channel.send(embed ? { embeds: [embed] } : "Cannot Find Query");
  },
};
