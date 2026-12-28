const { EmbedBuilder } = require("discord.js");
const { decode } = require("../../classes/lookup");
const { getJSON } = require("../../classes/http");

module.exports = {
  name: "roast",
  description: "Roast Another User",
  usage: "<@user>",
  async execute(message) {
    const user = message.mentions.users.first();
    if (!user) return message.channel.send("No user Mentioned");
    const { insult } = await getJSON("https://evilinsult.com/generate_insult.php", { query: { lang: "en", type: "json" } });
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${message.author.tag}'s roast to ${user.tag}`)
          .setDescription(decode(insult))
          .setTimestamp()
          .setFooter({ text: "Evil Insult API" }),
      ],
    });
  },
};
