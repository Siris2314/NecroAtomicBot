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
  "slowed", "sped", "speed", "reverb", "bass boosted", "8-?d", "live", "tutorial", "type beat", "(?<!original )mix",
  "rework", "refix", "re-?fix", "vip", "dub", "tribute", "demo", "piano", "guitar", "orchestral", "lo-?fi", "8-?bit", "chopped", "screwed",
  "pitched", "afro house", "1 hour", "loop", "reaction", "snippet", "preview", "inst", "fixed", "medley", "remake", "extended",
  "(?<!original |album |single )version", "prologue", "unreleased", "leak(ed)?", "ai",
];

const words = (text) => text.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]+/gu) ?? [];

// Words that uploads of the original often add. Any other extra word means a cover, a mashup or another version.
const HARMLESS = new Set([
  "official", "original", "music", "video", "audio", "lyric", "lyrics", "visualizer", "visualiser", "hd", "hq", "4k", "remaster", "remastered",
  "album", "single", "version", "explicit", "clean", "full", "song", "track", "soundtrack", "ost", "mv", "from", "the", "a", "and", "by", "with",
]);

/** Words of other versions that the text itself does not ask for. */
const unwantedVersions = (text) =>
  new RegExp(`\\b(${OTHER_VERSIONS.filter((word) => !new RegExp(`\\b(${word})\\b`, "i").test(text)).join("|")})\\b`, "i");

/** Takes notes such as "[Official Video]" and "(feat. ...)" out of a title, but keeps "(... Remix)". */
function withoutNotes(text) {
  const isVersion = new RegExp(`\\b(${OTHER_VERSIONS.join("|")})\\b`, "i");
  const short = text
    .replace(/\([^()]*\)|\[[^[\]]*\]/g, (part) => (isVersion.test(part) ? part : " "))
    .replace(/\s(feat|ft)\.?\s.*?(?=\s[-–—]\s|$)/i, " ")
    .replace(/\s+/g, " ")
    .trim();
  return words(short).length ? short : text;
}

/** Whether a search result is the song itself, and not a remix, a cover or another song. */
function isSameSong(entry, name, seconds = 0) {
  const title = entry.title ?? "";
  if (unwantedVersions(name).test(title)) return false;
  if (/\s\+\s/.test(title) && !name.includes("+")) return false; // several songs in one
  const known = new Set(words(name));
  const extra = words(title.replace(/[([]?\b(feat|ft)\b\.?[^)\]]*[)\]]?/i, " ")).filter((word) => !known.has(word) && !HARMLESS.has(word) && !/^(19|20)\d\d$/.test(word));
  if (extra.length) return false;
  // The same recording differs by a few seconds of silence at most, a remix nearly always by more.
  if (seconds && entry.duration && Math.abs(entry.duration - seconds) > Math.max(5, seconds * 0.03)) return false;
  const has = new Set(words(`${title} ${entry.uploader ?? ""}`));
  const [artist, ...rest] = withoutNotes(name).split(/\s[-–—]\s/);
  if (!rest.length) return words(artist).every((word) => has.has(word));
  const names = words(artist).filter((word) => !["the", "a", "and", "dj"].includes(word));
  return words(rest.join(" ")).every((word) => has.has(word)) && (!names.length || names.some((word) => has.has(word)));
}

/** Sorts search results by how well they fit: the words of the title, the length, and the kind of version. */
function rank(entries, text, seconds = 0) {
  const wanted = [...new Set(words(text))];
  const isOther = unwantedVersions(text);
  // An upload by the artist is more likely to be the original.
  const isArtist = ({ uploader }) => words(uploader ?? "").length > 0 && words(uploader).every((word) => wanted.includes(word));
  const score = (entry, index) => {
    const title = entry.title ?? "";
    const has = new Set(words(`${title} ${entry.uploader ?? ""}`));
    const missing = wanted.length ? wanted.filter((word) => !has.has(word)).length / wanted.length : 0;
    const difference = seconds && entry.duration ? Math.min(1, Math.abs(entry.duration - seconds) / seconds) : 0;
    return missing + 2 * difference + (isOther.test(title) ? 0.4 : 0) - (isArtist(entry) ? 0.1 : 0) + index * 0.005;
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
 * Plays the same song from another site. Remixes, covers and other versions are never played in its place.
 * Songs that are protected or only offered as a 30 second preview are skipped.
 * @param {string} name "Artist - Title"
 * @param {number} [seconds] length of the song, when it is known
 * @returns the stream, with the song that was found as `found`
 */
async function streamMatch(name, seconds = 0) {
  const text = withoutNotes(name);
  let failed = 0;
  const lists = await Promise.all(
    [searchSoundCloud, searchAudius].map((search) =>
      search(text).catch((error) => {
        failed++;
        console.error(`[music] ${search.name}:`, error.message);
        return [];
      })
    )
  );
  if (failed === lists.length) throw new Error("YouTube refused this song, and I could not reach SoundCloud or Audius. Please try again later.");
  const entries = lists.flat();
  const same = rank(entries.filter((entry) => isSameSong(entry, name, seconds)), text, seconds);
  if (same.length) {
    try {
      // yt-dlp goes through the list and stops after the first song that it can play.
      const result = await ytdlp.stream(same.map((entry) => entry.url), {
        args: ["--ignore-errors", "--max-downloads", "1"],
        format: "bestaudio[format_id!*=preview]/best[format_id!*=preview]",
      });
      return { ...result, found: same.find((entry) => entry.url === result.url) };
    } catch (error) {
      console.error(`[music] No match for ${name} could be played: ${error.message}`);
    }
  }
  throw new Error("YouTube refused this song, and I found no original that I can play on SoundCloud or Audius. I skipped it instead of playing another version.");
}

module.exports = { words, streamMatch, isSameSong, withoutNotes, rank, retryOnce, searchSoundCloud, searchAudius };
