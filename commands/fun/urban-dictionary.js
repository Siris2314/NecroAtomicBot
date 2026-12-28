const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "urban",
  description: "Looks Up Stuff on Urban Dictionary",
  usage: "<word>",
  async execute(message, args) {
    const term = args.join(" ");
    if (!term) return message.channel.send("Please specify word to look up");
    const { list } = await getJSON("https://api.urbandictionary.com/v0/define", { query: { term } });
    const [answer] = list;
    if (!answer) return message.channel.send("Word not found");
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(truncate(answer.word, 256))
          .setURL(answer.permalink)
          .setColor("Random")
          .addFields(
            { name: "DEFINITION", value: truncate(answer.definition, 1024) },
            { name: "EXAMPLE", value: truncate(answer.example || "None", 1024) },
            { name: "RATINGS", value: `${answer.thumbs_up} 👍 || ${answer.thumbs_down} 👎` }
          ),
      ],
    });
  },
};
