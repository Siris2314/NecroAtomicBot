const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const STORE = "https://store.steampowered.com";

module.exports = {
  name: "steam",
  description: "Searches Steam for games!",
  options: [{ name: "query", description: "Query to search for", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const term = interaction.options.getString("query");
    const { items } = await getJSON(`${STORE}/api/storesearch`, { query: { cc: "us", l: "en", term } });
    if (!items.length) return interaction.followUp({ content: `No search results found for **${term}**!`, allowedMentions: { parse: [] } });
    const [{ id }] = items;
    const { data } = (await getJSON(`${STORE}/api/appdetails`, { query: { appids: id, cc: "us", l: "en" } }))[id];
    const price = data.price_overview;
    const fields = {
      Price: !price ? (data.is_free ? "Free" : "???") : price.discount_percent ? `~~${price.initial_formatted}~~ ${price.final_formatted}` : price.final_formatted,
      Metascore: data.metacritic?.score,
      Recommendations: data.recommendations?.total.toLocaleString("en-US"),
      Platforms: Object.keys(data.platforms ?? {}).filter((name) => data.platforms[name]).join(", "),
      "Release Date": data.release_date?.date,
      "DLC Count": data.dlc?.length ?? "0",
      Developers: data.developers?.join(", "),
      Publishers: data.publishers?.join(", "),
    };
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor("Random")
          .setFooter({ text: "Powered by Steam WEB API" })
          .setTitle(truncate(data.name, 256))
          .setURL(`${STORE}/app/${id}`)
          .setImage(data.header_image)
          .addFields(Object.entries(fields).map(([name, value]) => ({ name: `❯\u2000${name}`, value: `•\u2000 ${truncate(value || "???", 1000)}`, inline: true }))),
      ],
    });
  },
};
