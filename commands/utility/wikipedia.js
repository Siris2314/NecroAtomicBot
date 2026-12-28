const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const headers = { "User-Agent": "discord-wiki-command/1.0" };

module.exports = {
  name: "wiki",
  description: "Search for wikipedia",
  usage: "<topic>",
  async execute(message, args) {
    const query = args.join(" ");
    if (!query) return message.channel.send("Provide query to search");
    const { query: found } = await getJSON("https://en.wikipedia.org/w/api.php", {
      query: { action: "query", list: "search", srsearch: query, srlimit: 1, format: "json" }, headers,
    });
    if (!found.search.length) return message.channel.send("Provide a valid query to search");
    const page = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(found.search[0].title)}`, { headers });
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
