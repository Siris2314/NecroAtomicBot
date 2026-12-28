const { twitchEmbed } = require("../../classes/lookup");

module.exports = {
  name: "twinfo",
  description: "Returns twitch stats and information about a streamer",
  usage: "<streamer>",
  async execute(message, args) {
    if (!/^\w{2,25}$/.test(args[0] ?? "")) return message.channel.send("Please provide a twitch user");
    const embed = await twitchEmbed(args[0].toLowerCase());
    return message.channel.send(embed ? { embeds: [embed] } : "Twitch Profile Does not exist");
  },
};
