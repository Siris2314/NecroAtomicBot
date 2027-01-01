// Anime and manga lookups: MyAnimeList (through Jikan), AniList, Kitsu and trace.moe.
const { EmbedBuilder } = require("discord.js");
const striptags = require("striptags");
const { BOT_HEADERS, getBuffer, getJSON, getPublicFile } = require("./http");
const { truncate } = require("./util");

const JIKAN = "https://api.jikan.moe/v4";
const JIKAN_TIMEOUT = 6_000;
const JIKAN_PAUSE = 10 * 60_000; // after a failure, so that not every search has to wait for the timeout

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

const DETAIL_FIELDS = `
  idMal
  siteUrl
  title { romaji english native }
  synonyms
  format
  episodes
  duration
  status
  season
  seasonYear
  source
  averageScore
  popularity
  favourites
  genres
  description(asHtml: false)
  startDate { year month day }
  endDate { year month day }
  rankings { rank type allTime }
  studios { nodes { name isAnimationStudio } }
  characters(perPage: 15, sort: [ROLE, RELEVANCE]) { edges { role node { name { full } } } }
  staff(perPage: 15, sort: RELEVANCE) { edges { role node { name { full } } } }
  coverImage { extraLarge }`;

/** "NOT_YET_RELEASED" -> "Not yet released" */
const readable = (text) => (text ? text[0] + text.slice(1).toLowerCase().replaceAll("_", " ") : null);

/** The first AniList result, with the same names that Jikan uses. */
async function searchDetails(query, adult) {
  const data = await anilist(
    `query ($search: String, $adult: Boolean) {
      Page(perPage: 1) { media(sort: SEARCH_MATCH, type: ANIME, search: $search, isAdult: $adult) { ${DETAIL_FIELDS} } }
    }`,
    { search: query, adult: adult ? undefined : false }
  );
  const [media] = data.Page.media;
  if (!media) return null;
  const rank = (type) => media.rankings.find((entry) => entry.type === type && entry.allTime)?.rank;
  const studios = (own) => media.studios.nodes.filter((studio) => studio.isAnimationStudio === own);
  const people = (list, build) => list.edges.map(({ role, node }) => build({ name: node.name.full }, role));
  return {
    site: "AniList",
    mal_id: media.idMal,
    url: media.siteUrl,
    title: media.title.romaji,
    title_english: media.title.english,
    title_japanese: media.title.native,
    title_synonyms: media.synonyms,
    type: media.format,
    episodes: media.episodes,
    duration: media.duration && `${media.duration} min per ep`,
    status: readable(media.status),
    season: readable(media.season),
    year: media.seasonYear,
    source: readable(media.source),
    score: media.averageScore && media.averageScore / 10,
    rank: rank("RATED"),
    popularity: rank("POPULAR"),
    members: media.popularity,
    favorites: media.favourites,
    genres: media.genres.map((name) => ({ name })),
    synopsis: plain(media.description),
    aired: { string: day(media.startDate) && `${day(media.startDate)} to ${day(media.endDate) ?? "?"}` },
    studios: studios(true),
    producers: studios(false),
    images: { jpg: { large_image_url: media.coverImage.extraLarge } },
    characters: people(media.characters, (character, role) => ({ character, role: readable(role) })),
    staff: people(media.staff, (person, role) => ({ person, positions: [role] })),
  };
}

let jikanFailedAt = 0;

/**
 * The first MyAnimeList result, or null. Adult titles only show up in age-restricted channels.
 * When MyAnimeList's service does not answer, the result comes from AniList.
 */
async function searchMal(query, { adult = false } = {}) {
  if (Date.now() - jikanFailedAt > JIKAN_PAUSE) {
    try {
      const { data } = await getJSON(`${JIKAN}/anime`, { query: { q: query, limit: 1, sfw: adult ? undefined : true }, timeout: JIKAN_TIMEOUT });
      return data[0] ? { site: "MyAnimeList", ...data[0] } : null;
    } catch (error) {
      jikanFailedAt = Date.now();
      console.error("Jikan, using AniList:", error.message);
    }
  }
  return searchDetails(query, adult);
}

/** People of a searchMal result, which AniList sends along. */
const peopleOf = (kind) => async (anime) => anime[kind] ?? (await getJSON(`${JIKAN}/anime/${anime.mal_id}/${kind}`, { timeout: JIKAN_TIMEOUT })).data;
const malCharacters = peopleOf("characters");
const malStaff = peopleOf("staff");

/** Finds the anime a screenshot was taken from and describes it. */
async function traceEmbed(imageUrl, { adult = false } = {}) {
  // Sent as a file, because trace.moe cannot open every link.
  const { result } = await getJSON("https://api.trace.moe/search", {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" }, // it refuses files without a type, but reads other kinds as well
    body: await getPublicFile(imageUrl),
    timeout: 60_000,
  });
  if (!result?.length) return null;
  const [found] = result;
  const sure = found.similarity >= 0.9; // trace.moe says that results below 90% are most likely wrong
  const media = await getAnilist(found.anilist);
  if (media.isAdult && !adult) return null;
  return new EmbedBuilder()
    .setTitle(truncate(`${sure ? "Found!" : "Not sure, but this is the closest"} | ${media.title.english ?? media.title.romaji}`, 256))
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

const MAX_GIF = 9 * 1024 * 1024; // Discord takes uploads of up to 10 MB

const GIFS = [
  async (action) => (await getJSON(`https://nekos.best/api/v2/${action}`, { headers: BOT_HEADERS, timeout: 8_000 })).results[0].url,
  async (action) =>
    // This site has no bonk.
    (await getJSON("https://api.otakugifs.xyz/gif", { query: { reaction: action === "bonk" ? "slap" : action }, headers: BOT_HEADERS, timeout: 8_000 })).url,
];

/** A gif for hug, kiss and bonk, or null when no site answers. */
async function reactionGif(action) {
  for (const find of GIFS) {
    try {
      const gif = await getBuffer(await find(action), { headers: BOT_HEADERS, timeout: 10_000 });
      if (gif.length <= MAX_GIF) return gif;
    } catch (error) {
      console.error(`${action} gif:`, error.message);
    }
  }
  return null;
}

/** The message that hug, kiss and bonk answer with. The gif is uploaded, because nekos.best refuses links from other sites. */
async function reaction(action, title) {
  const embed = new EmbedBuilder().setColor("#2F3136").setTitle(truncate(title, 256)).setTimestamp();
  const gif = await reactionGif(action);
  if (!gif) return { embeds: [embed] };
  const name = `${action}.gif`;
  return { embeds: [embed.setImage(`attachment://${name}`)], files: [{ attachment: gif, name }] };
}

async function searchManga(text) {
  const { data } = await getJSON("https://kitsu.app/api/edge/manga", {
    query: { "filter[text]": text, "page[limit]": 10 },
    headers: { Accept: "application/vnd.api+json" },
  });
  return data.map(({ id, attributes }) => ({ id, ...attributes }));
}

module.exports = {
  anilistEmbed, malCharacters, malStaff, reaction, searchAnilist, searchMal, searchManga, traceEmbed, trailerUrl,
};
