// Finds a song on other sites when YouTube refuses the server, which it often does in data centres.
const ytdlp = require("./ytdlp");
const { getJSON } = require("../http");

/** SoundCloud now and then fails to hand out the id that its search needs. The next attempt works. */
async function retryOnce(run) {
  try {
    return await run();
  } catch (error) {
    console.error("[music] SoundCloud, trying again:", error.message);
    return run();
  }
}

const OTHER_VERSIONS = [
  "remix", "cover", "edit", "bootleg", "mashup", "vs", "flip", "karaoke", "instrumental", "acapella", "freestyle", "parody", "nightcore",
  "slowed", "sped", "speed", "reverb", "bass boosted", "8-?d", "live", "tutorial", "type beat", "(?<!original |extended )mix",
];

const words = (text) => text.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Sorts search results by how well they fit: the words of the title, the length, and whether they are
 * another version that was not asked for. The order of the site decides between similar ones.
 */
function rank(entries, text, seconds = 0) {
  const wanted = [...new Set(words(text))];
  const isOther = new RegExp(`\\b(${OTHER_VERSIONS.filter((word) => !new RegExp(`\\b${word}\\b`, "i").test(text)).join("|")})\\b`, "i");
  const score = (entry, index) => {
    const title = entry.title ?? "";
    const has = new Set(words(`${title} ${entry.uploader ?? ""}`));
    const missing = wanted.length ? wanted.filter((word) => !has.has(word)).length / wanted.length : 0;
    const difference = seconds && entry.duration ? Math.min(1, Math.abs(entry.duration - seconds) / seconds) : 0;
    return missing + 2 * difference + (isOther.test(title) ? 0.4 : 0) + index * 0.005;
  };
  return entries
    .map((entry, index) => ({ entry, score: score(entry, index) }))
    .sort((a, b) => a.score - b.score)
    .map(({ entry }) => entry);
}

async function searchSoundCloud(text) {
  const { entries = [] } = await retryOnce(() => ytdlp.info(`scsearch10:${text}`, ["--flat-playlist"]));
  return entries
    .filter((entry) => entry?.url)
    .map(({ url, title, uploader, duration }) => ({ site: "SoundCloud", url, title, uploader, duration }));
}

async function searchAudius(text) {
  const { data } = await getJSON("https://api.audius.co/v1/tracks/search", {
    query: { query: text, limit: 10, app_name: "DiscordMusicBot" },
    timeout: 10_000,
  });
  return (data ?? [])
    .filter((track) => track.is_streamable && !track.is_delete && track.access?.stream !== false)
    .slice(0, 10)
    .map(({ id, title, user, duration }) => ({
      site: "Audius", url: `https://api.audius.co/v1/tracks/${encodeURIComponent(id)}/stream`, title, uploader: user?.name, duration,
    }));
}

/**
 * Plays the best match, skipping songs that are protected or only offered as a 30 second preview.
 * @param {string} text artist and title
 * @param {number} [seconds] length of the song, when it is known
 * @returns the stream, with the song that was found as `found`
 */
async function streamMatch(text, seconds = 0) {
  const lists = await Promise.all(
    [searchSoundCloud, searchAudius].map((search) =>
      search(text).catch((error) => {
        console.error(`[music] ${search.name}:`, error.message);
        return [];
      })
    )
  );
  // First of each site, second of each site and so on, so that neither is preferred.
  const entries = Array.from({ length: 10 }, (_, index) => lists.map((list) => list[index])).flat().filter(Boolean);
  if (!entries.length) throw new Error("I found this song nowhere else either");
  const ranked = rank(entries, text, seconds);
  // yt-dlp goes through the list and stops after the first song that it can play.
  const result = await ytdlp.stream(ranked.map((entry) => entry.url), {
    args: ["--ignore-errors", "--max-downloads", "1"],
    format: "bestaudio[format_id!*=preview]/best[format_id!*=preview]",
  });
  return { ...result, found: ranked.find((entry) => entry.url === result.url) };
}

module.exports = { streamMatch, rank, retryOnce, searchSoundCloud, searchAudius };
