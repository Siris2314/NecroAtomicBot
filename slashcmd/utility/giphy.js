const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");

module.exports = {
  name: "giphy",
  description: "Search for a gif from giphy",
  options: [{ name: "query", description: "The query to search gifs for", type: ApplicationCommandOptionType.String, max_length: 50, required: true }],
  run: async (client, interaction) => {
    if (!process.env.giphy) return interaction.followUp("This command needs a free key from https://developers.giphy.com in the `giphy` setting.");
    const { data } = await getJSON("https://api.giphy.com/v1/gifs/search", {
      query: { api_key: process.env.giphy, q: interaction.options.getString("query"), limit: 1, rating: "pg-13" },
    });
    if (!data.length) return interaction.followUp("No gif found");
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor(client.color.midnightblue)
          .setImage(data[0].images.original.url)
          .setFooter({ text: "Powered by GIPHY" })
          .setTimestamp(),
      ],
    });
  },
};
