// Searches and small web services that several commands share.
const { EmbedBuilder } = require("discord.js");
const spotify = require("spotify-url-info")(fetch);
const striptags = require("striptags");
const { getBuffer, getJSON, getText } = require("./http");
const { truncate } = require("./util");

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#x27": "'", "#39": "'" };
const decode = (html) => striptags(html).replace(/&(#?\w+);/g, (match, name) => entities[name] ?? match).trim();

/** First web result as { title, snippet, link, image }, or null. */
async function searchWeb(query) {
  const { serpapi, google, googleid } = process.env;
  if (serpapi) {
    const data = await getJSON("https://serpapi.com/search.json", { query: { engine: "google", q: query, safe: "active", api_key: serpapi } });
    const [result] = data.organic_results ?? [];
    return result ? { title: result.title, snippet: result.snippet, link: result.link, image: result.thumbnail, source: "Google" } : null;
  }
  if (google && googleid) {
    const data = await getJSON("https://customsearch.googleapis.com/customsearch/v1", { query: { q: query, cx: googleid, key: google, safe: "active" } });
    const [result] = data.items ?? [];
    return result
      ? { title: result.title, snippet: result.snippet, link: result.link, image: result.pagemap?.cse_image?.[0]?.src, source: "Google" }
      : null;
  }
  const html = await getText("https://html.duckduckgo.com/html/", { query: { q: query, kp: 1 } });
  for (const block of html.split(/<div class="result results_links/).slice(1)) {
    const [, href, title] = block.match(/class="result__a" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/) ?? [];
    if (!href || href.includes("duckduckgo.com/y.js")) continue; // an advert
    const target = new URL(decode(href), "https://duckduckgo.com");
    return {
      title: decode(title),
      snippet: decode(block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? ""),
      link: target.searchParams.get("uddg") ?? target.href,
      source: "DuckDuckGo",
    };
  }
  return null;
}

async function searchEmbed(query) {
  const result = await searchWeb(query);
  if (!result) return null;
  return new EmbedBuilder()
    .setColor("#2F3136")
    .setTitle(truncate(result.title, 256))
    .setDescription(truncate(result.snippet, 4096) || null)
    .setURL(result.link)
    .setImage(/^https?:/.test(result.image) ? result.image : null)
    .setFooter({ text: `Powered by ${result.source}` });
}

/** Links to pictures. Google Images with a serpapi key, freely licensed pictures from Openverse without. */
async function searchImages(query) {
  if (process.env.serpapi) {
    const data = await getJSON("https://serpapi.com/search.json", { query: { engine: "google_images", q: query, safe: "active", api_key: process.env.serpapi } });
    return (data.images_results ?? []).slice(0, 20).map((image) => image.original).filter((url) => /^https:/.test(url));
  }
  const { results } = await getJSON("https://api.openverse.org/v1/images/", { query: { q: query, page_size: 20 } });
  return results.map((image) => image.url);
}

async function translate(text, to = "en") {
  const data = await getJSON("https://translate.googleapis.com/translate_a/single", {
    query: { client: "gtx", sl: "auto", tl: to, dt: "t", q: text },
  });
  return { text: data[0].map(([part]) => part ?? "").join(""), from: data[2] };
}

const screenshot = (url) => getBuffer(`https://image.thum.io/get/width/1920/crop/700/noanimate/${url}`, { timeout: 60_000 });

const isSpotify = (text) => /^https:\/\/open\.spotify\.com\//.test(text ?? "");

/** Details and the 30 second preview of a Spotify link. */
async function spotifyPreview(url) {
  const info = await spotify.getPreview(url);
  const embed = new EmbedBuilder()
    .setTitle(truncate(info.title, 256))
    .setURL(info.link)
    .setColor("Red")
    .addFields(
      { name: "Artist", value: truncate(info.artist || "Unknown", 1024), inline: true },
      { name: "Release Date", value: info.date ? info.date.slice(0, 10) : "Unknown", inline: true },
      { name: "Description", value: truncate(info.description || "No description available", 1024), inline: true }
    )
    .setImage(info.image ?? null);
  return { embed, audio: info.audio };
}

async function twitchEmbed(name) {
  const [user] = await getJSON("https://api.ivr.fi/v2/twitch/user", { query: { login: name } });
  if (!user) return null;
  const date = (value) => (value ? `<t:${Math.floor(new Date(value).getTime() / 1000)}:F>` : "Unknown");
  const type = user.roles?.isPartner ? "Partner" : user.roles?.isAffiliate ? "Affiliate" : "Streamer";
  return new EmbedBuilder()
    .setTitle(`Twitch Stats for ${user.displayName}`)
    .setURL(`https://www.twitch.tv/${user.login}`)
    .setColor(0x9146ff)
    .setDescription(truncate(user.bio, 4096) || "No description")
    .addFields(
      { name: "Total Number of Followers", value: (user.followers ?? 0).toLocaleString("en-US"), inline: true },
      { name: "Streamer Type", value: type, inline: true },
      { name: "Account Created At", value: date(user.createdAt) },
      {
        name: "Currently Live",
        value: user.stream ? `Yes, ${user.stream.game?.displayName ?? "no category"} with ${(user.stream.viewersCount ?? 0).toLocaleString("en-US")} viewers` : "No",
      },
      { name: "Last Stream", value: `${truncate(user.lastBroadcast?.title, 900) || "No title"}\n${date(user.lastBroadcast?.startedAt)}` }
    )
    .setThumbnail(user.logo ?? null)
    .setImage(user.banner ?? null);
}

module.exports = {
  decode, isSpotify, screenshot, searchEmbed, searchImages, spotifyPreview, translate, twitchEmbed,
};
