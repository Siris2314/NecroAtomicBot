// Anime and manga lookups: MyAnimeList (through Jikan), AniList, Kitsu and trace.moe.
const { EmbedBuilder } = require("discord.js");
const striptags = require("striptags");
const { getJSON } = require("./http");
const { truncate } = require("./util");

const JIKAN = "https://api.jikan.moe/v4";

const MEDIA_FIELDS = `
  id
  title { romaji english }
  coverImage { extraLarge color }
  bannerImage
  description(asHtml: false)
  genres
  meanScore
  siteUrl
  status
  startDate { year month day }
  endDate { year month day }
  episodes
  isAdult
  trailer { id site }`;

async function anilist(query, variables) {
  const { data } = await getJSON("https://graphql.anilist.co", { method: "POST", body: { query, variables } });
  return data;
}

/** @param {"ANIME" | "MANGA"} type */
async function searchAnilist(type, search, count = 5, { adult = false } = {}) {
  const data = await anilist(
    `query ($search: String, $type: MediaType, $count: Int, $adult: Boolean) {
      Page(perPage: $count) { media(sort: SEARCH_MATCH, type: $type, search: $search, isAdult: $adult) { ${MEDIA_FIELDS} } }
    }`,
    { search, type, count, adult: adult ? undefined : false }
  );
  return data.Page.media;
}

const getAnilist = async (id) => (await anilist(`query ($id: Int) { Media(id: $id) { ${MEDIA_FIELDS} } }`, { id })).Media;

const day = ({ day: d, month, year }) => (year ? [d, month, year].filter(Boolean).join("-") : null);
const plain = (html) => striptags(html ?? "").trim();

function trailerUrl({ trailer }) {
  if (trailer?.site === "youtube") return `https://www.youtube.com/watch?v=${trailer.id}`;
  if (trailer?.site === "dailymotion") return `https://www.dailymotion.com/video/${trailer.id}`;
  return null;
}

function anilistEmbed(media) {
  const fields = [
    ["Mean Score", media.meanScore],
    ["Episodes", media.episodes],
    ["Status", media.status],
    ["Start Date", day(media.startDate)],
    ["End Date", day(media.endDate)],
    ["Genres", media.genres.join(" | ")],
    ["NSFW", media.isAdult && "Yes"],
  ].filter(([, value]) => value);
  return new EmbedBuilder()
    .setColor(media.isAdult ? 0xbf0909 : 0x0cca4a)
    .setTitle(truncate(media.title.romaji, 256))
    .setURL(media.siteUrl)
    .setThumbnail(media.coverImage.extraLarge)
    .setDescription(truncate(plain(media.description) || "No Description", 4096))
    .addFields(fields.map(([name, value]) => ({ name, value: String(value), inline: true })));
}

/** The first MyAnimeList result, or null. Adult titles only show up in age-restricted channels. */
async function searchMal(query, { adult = false } = {}) {
  const { data } = await getJSON(`${JIKAN}/anime`, { query: { q: query, limit: 1, sfw: adult ? undefined : true } });
  return data[0] ?? null;
}

const malCharacters = async (id) => (await getJSON(`${JIKAN}/anime/${id}/characters`)).data;
const malStaff = async (id) => (await getJSON(`${JIKAN}/anime/${id}/staff`)).data;

/** Finds the anime a screenshot was taken from and describes it. */
async function traceEmbed(imageUrl, { adult = false } = {}) {
  const { result } = await getJSON("https://api.trace.moe/search", { query: { url: imageUrl }, timeout: 60_000 });
  if (!result?.length) return null;
  const [found] = result;
  const media = await getAnilist(found.anilist);
  if (media.isAdult && !adult) return null;
  return new EmbedBuilder()
    .setTitle(truncate(`Found! | ${media.title.english ?? media.title.romaji}`, 256))
    .setDescription(`${truncate(plain(media.description), 200)} **[[Read More](${media.siteUrl})]**`)
    .addFields(
      {
        name: "Traced Image/Video",
        value: `EP. ${found.episode ?? "?"} [Video Clip](${found.video}) | [Image](${found.image})`,
        inline: true,
      },
      { name: "Match", value: `${(found.similarity * 100).toFixed(1)}%`, inline: true },
      { name: "Status", value: `${media.episodes ?? "?"} Episodes | ${media.status}`, inline: true }
    )
    .setImage(media.bannerImage)
    .setColor(media.coverImage.color ?? 0xffffff);
}

/** A gif for hug, kiss, bonk and so on. */
async function reactionGif(action) {
  try {
    return (await getJSON(`https://nekos.best/api/v2/${action}`)).results[0].url;
  } catch {
    return (await getJSON(`https://api.waifu.pics/sfw/${action}`)).url;
  }
}

/** The picture message that hug, kiss and bonk answer with. */
const reactionEmbed = async (action, title) =>
  new EmbedBuilder().setImage(await reactionGif(action)).setColor("#2F3136").setTitle(truncate(title, 256)).setTimestamp();

async function searchManga(text) {
  const { data } = await getJSON("https://kitsu.app/api/edge/manga", {
    query: { "filter[text]": text, "page[limit]": 10 },
    headers: { Accept: "application/vnd.api+json" },
  });
  return data.map(({ id, attributes }) => ({ id, ...attributes }));
}

module.exports = {
  anilistEmbed, malCharacters, malStaff, reactionEmbed, searchAnilist, searchMal, searchManga, traceEmbed, trailerUrl,
};
