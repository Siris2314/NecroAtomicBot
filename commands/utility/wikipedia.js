const { EmbedBuilder } = require("discord.js");
const { BOT_HEADERS: headers, getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

/** Title of the best article for a search, or undefined. */
async function findTitle(query) {
  const data = await getJSON("https://en.wikipedia.org/w/api.php", {
    query: { action: "query", list: "search", srsearch: query, srlimit: 1, format: "json" }, headers,
  });
  if (data.query) return data.query.search[0]?.title;
  // The search is sometimes too busy. An article with exactly that name can still be opened.
  console.error("wiki:", data.error?.info ?? data.error?.code);
  return query;
}

module.exports = {
  name: "wiki",
  description: "Search for wikipedia",
  usage: "<topic>",
  async execute(message, args) {
    const query = args.join(" ");
    if (!query) return message.channel.send("Provide query to search");
    const title = await findTitle(query);
    if (!title) return message.channel.send("Provide a valid query to search");
    let page;
    try {
      page = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers });
    } catch (error) {
      console.error("wiki:", error.message);
      return message.channel.send("Wikipedia is busy right now. Please try again in a moment.");
    }
    const url = page.content_urls.desktop.page;
    const more = page.type === "disambiguation" ? ` Links for Topic You Searched [Link](${url})` : "";
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor("Random")
          .setTitle(truncate(page.title, 256))
          .setThumbnail(page.thumbnail?.source ?? null)
          .setURL(url)
          .setDescription(truncate(page.extract, 3900) + more),
      ],
    });
  },
};
