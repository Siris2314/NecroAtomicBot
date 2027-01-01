const { traceEmbed } = require("../../classes/anime");

module.exports = {
  name: "trace",
  description: "Traces Image to Return Anime name",
  usage: "(with a picture attached)",
  async execute(message) {
    const image = message.attachments.first()?.url;
    if (!image) return message.channel.send("no image provided");
    await message.channel.sendTyping();
    let embed;
    try {
      embed = await traceEmbed(image, { adult: message.channel.nsfw });
    } catch (error) {
      console.error("trace:", error.message);
      return message.channel.send("I could not search for that picture. Please try another one.");
    }
    return message.channel.send(embed ? { embeds: [embed] } : "No result found");
  },
};
