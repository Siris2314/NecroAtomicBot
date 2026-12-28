const { EmbedBuilder } = require("discord.js");
const countries = require("./country.json");
const { getJSON, getText } = require("../../classes/http");
const { decode } = require("../../classes/lookup");
const { truncate } = require("../../classes/util");

async function fromNewsApi(country) {
  const { articles } = await getJSON("https://newsapi.org/v2/top-headlines", {
    query: { country, pageSize: 5 }, headers: { "X-Api-Key": process.env.news },
  });
  return articles.map((article) => ({
    title: article.title, url: article.url, source: article.author ?? article.source?.name, text: article.description, image: article.urlToImage, date: article.publishedAt,
  }));
}

/** Google News needs no key. */
async function fromGoogleNews(country) {
  const code = country.toUpperCase();
  const xml = await getText("https://news.google.com/rss", { query: { hl: "en", gl: code, ceid: `${code}:en` } });
  const tag = (item, name) => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1].replace(/<!\[CDATA\[|\]\]>/g, "") ?? "");
  return xml.split("<item>").slice(1, 6).map((item) => ({
    title: tag(item, "title"), url: tag(item, "link"), source: tag(item, "source"), date: tag(item, "pubDate"),
  }));
}

module.exports = {
  name: "news",
  description: "Shows top 5 news headlines",
  usage: "<country, for example US or China>",
  async execute(message, args) {
    const text = args.join(" ").toLowerCase();
    const country = Object.entries(countries).find(([name, code]) => name.trim().toLowerCase() === text || code.toLowerCase() === text)?.[1].toLowerCase();
    if (!country) return message.channel.send("Put correct country (ex: China or CN)");
    let articles = process.env.news ? await fromNewsApi(country).catch(() => []) : [];
    if (!articles.length) articles = await fromGoogleNews(country);
    if (!articles.length) return message.channel.send("There are no headlines for that country");
    return message.channel.send({
      embeds: articles.map((article) => {
        const embed = new EmbedBuilder()
          .setColor("Green")
          .setTitle(truncate(article.title, 256))
          .setURL(article.url)
          .setDescription(truncate(article.text, 500) || null)
          .setThumbnail(/^https?:/.test(article.image) ? article.image : null)
          .setTimestamp(article.date ? new Date(article.date) : null);
        if (article.source) embed.setAuthor({ name: truncate(article.source, 256) });
        return embed;
      }),
    });
  },
};
