const { EmbedBuilder } = require("discord.js");
const { getJSON, HttpError } = require("../../classes/http");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "dictionary",
  description: "Searches dictionary for terms",
  usage: "<word>",
  async execute(message, args) {
    const query = args.join(" ");
    if (!query) return message.channel.send("Please provide a query to search");
    let entry;
    try {
      [entry] = await getJSON(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query)}`);
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) return message.channel.send("Word not found");
      throw error;
    }
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(truncate(`${entry.word} ${entry.phonetic ?? ""}`, 256))
          .addFields(
            entry.meanings.slice(0, 5).map((meaning) => ({
              name: meaning.partOfSpeech,
              value: truncate(meaning.definitions.slice(0, 3).map(({ definition }) => `- ${definition}`).join("\n"), 1024),
            }))
          )
          .setColor("Random"),
      ],
    });
  },
};
