const { setTimeout: sleep } = require("node:timers/promises");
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

// Countries with an English edition of Google News. For others, Google would silently send the American one.
const ENGLISH = new Set("US GB AU CA IN IE NZ ZA SG MY PH PK NG KE GH BW ET IL NA TZ UG ZW".split(" "));

/** Google News needs no key. */
async function fromGoogleNews(name, country) {
  const code = country.toUpperCase();
  const english = ENGLISH.has(code);
  const url = `https://news.google.com/rss${english ? "" : `/headlines/section/geo/${encodeURIComponent(name)}`}`;
  const query = english ? { hl: `en-${code}`, gl: code, ceid: `${code}:en` } : { hl: "en-US", gl: "US", ceid: "US:en" };
  const load = () => getText(url, { query });
  // Google sometimes refuses a request and answers the next one.
  const xml = await load().catch(() => sleep(1_500).then(load));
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
    const found = Object.entries(countries).find(([name, code]) => name.trim().toLowerCase() === text || code.toLowerCase() === text);
    if (!found) return message.channel.send("Put correct country (ex: China or CN)");
    const [name, country] = [found[0].trim(), found[1].toLowerCase()];
    let articles = process.env.news ? await fromNewsApi(country).catch(() => []) : [];
    try {
      if (!articles.length) articles = await fromGoogleNews(name, country);
    } catch (error) {
      console.error("news:", error.message);
      return message.channel.send("The news site is not answering right now. Please try again in a moment.");
    }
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
