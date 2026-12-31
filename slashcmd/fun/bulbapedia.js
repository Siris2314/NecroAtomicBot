const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { BOT_HEADERS, getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "bulbapedia",
  description: "Search Bulbapedia",
  options: [{ name: "query", description: "The query to search for", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const { query } = await getJSON("https://bulbapedia.bulbagarden.net/w/api.php", {
      query: {
        action: "query", generator: "search", gsrsearch: interaction.options.getString("query"), gsrlimit: 1,
        prop: "extracts|pageimages|info", inprop: "url", exintro: 1, explaintext: 1, pithumbsize: 300, format: "json", formatversion: 2,
      },
      headers: BOT_HEADERS,
    });
    const page = query?.pages?.[0];
    if (!page) return interaction.followUp("Could not find any results.");
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3e7614)
          .setTitle(truncate(page.title, 256))
          .setAuthor({ name: "Bulbapedia", url: "https://bulbapedia.bulbagarden.net/" })
          .setDescription(truncate(page.extract, 2000) || null)
          .setThumbnail(page.thumbnail?.source ?? null)
          .setURL(page.fullurl),
      ],
    });
  },
};
