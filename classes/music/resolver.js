// Turns what a member typed (a link or a search) into songs for the queue.
const spotify = require("spotify-url-info")(fetch);
const { isAudioFile, nameOf } = require("./direct");
const { retryOnce } = require("./matches");
const ytdlp = require("./ytdlp");
const { getJSON } = require("../http");
const { formatSeconds } = require("../util");

const MAX_PLAYLIST = 200;
const YOUTUBE_HOSTS = /^(www\.|m\.|music\.)?youtube\.com$|^youtu\.be$/;
const SOUNDCLOUD_HOSTS = /^(www\.|m\.|on\.)?soundcloud\.com$/;
const OTHER_HOSTS = /^([\w-]+\.)?bandcamp\.com$|^(www\.|m\.)?mixcloud\.com$/;

class UserError extends Error {}

/** "Song (Official Video)" -> "Song" */
const cleanName = (name) =>
  name.replace(/\s*[([][^)\]]*(official|video|audio|lyrics?|visuali[sz]er|remaster(ed)?|\bHD\b|\b4K\b)[^)\]]*[)\]]/gi, "").trim() || name;

function toSong(entry, requestedBy) {
  const site = entry.ie_key ?? entry.extractor_key;
  const isYouTube = site ? /youtube/i.test(site) : /^[\w-]{11}$/.test(entry.id ?? "");
  const url = entry.webpage_url ?? (isYouTube ? `https://www.youtube.com/watch?v=${entry.id}` : entry.url);
  return {
    name: cleanName(entry.title ?? url),
    author: entry.channel ?? entry.uploader ?? "",
    url,
    seconds: entry.duration ?? 0,
    duration: entry.live_status === "is_live" || entry.is_live ? "LIVE" : entry.duration ? formatSeconds(entry.duration) : "Unknown",
    thumbnail: entry.thumbnail ?? entry.thumbnails?.at(-1)?.url ?? (isYouTube ? `https://i.ytimg.com/vi/${entry.id}/hqdefault.jpg` : null),
    requestedBy,
  };
}

/** Deleted and private videos stay in YouTube playlists as empty entries. */
const isPlayable = (entry) => entry && !/^\[(private|deleted) video\]$/i.test(entry.title ?? "");

function toSpotifySong(track, image, requestedBy) {
  const id = track.uri?.split(":")[2];
  return {
    name: track.artist ? `${track.artist} - ${track.name}` : track.name,
    author: track.artist ?? "",
    url: id ? `https://open.spotify.com/track/${id}` : null,
    seconds: Math.round((track.duration ?? 0) / 1000),
    duration: formatSeconds((track.duration ?? 0) / 1000),
    thumbnail: image ?? null,
    // Spotify does not let other programs play its audio, so the same song is searched on YouTube.
    search: `${track.artist ?? ""} ${track.name}`.trim(),
    requestedBy,
  };
}

async function fromSpotify(url, requestedBy) {
  const type = url.pathname.match(/\/(track|album|playlist|artist)\/\w+/)?.[1];
  if (!type) throw new UserError("I can only play Spotify tracks, albums, playlists and artists.");
  let details;
  try {
    details = await spotify.getDetails(url.href);
  } catch (error) {
    console.error("[music] Spotify:", error.message.split("\n")[0]);
    throw new UserError("I could not read that Spotify link. Private playlists cannot be opened.");
  }
  const songs = details.tracks.filter((track) => track?.name).map((track) => toSpotifySong(track, details.preview.image, requestedBy));
  if (type === "track") return { songs: songs.slice(0, 1) };
  return { songs, playlist: { name: details.preview.title, thumbnail: details.preview.image } };
}

const simplify = (text) => text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Length of a song in seconds from Deezer's public search, or 0 when it is not clearly the same song. */
async function findLength(name) {
  try {
    const { data = [] } = await getJSON("https://api.deezer.com/search", { query: { q: name, limit: 5 }, timeout: 5000 });
    const wanted = ` ${simplify(name)} `;
    const has = (text) => Boolean(simplify(text ?? "")) && wanted.includes(` ${simplify(text)} `);
    return data.find((track) => has(track.artist?.name) && has(track.title_short ?? track.title))?.duration ?? 0;
  } catch (error) {
    console.error("[music] Deezer:", error.message);
    return 0;
  }
}

/**
 * YouTube's public preview service answers at once, and also when YouTube refuses the server. The player can then find
 * the song on another site by its title. The length is not in the preview: it is known when the song loads.
 */
async function fromPreview(url, requestedBy) {
  const { title, author_name: channel = "", thumbnail_url: thumbnail } = await getJSON("https://www.youtube.com/oembed", {
    query: { format: "json", url: url.href },
  });
  if (!title) throw new Error("YouTube sent no title");
  const name = cleanName(title);
  // YouTube names the channels it makes for artists "Artist - Topic", and their titles leave the artist out.
  const artist = channel.match(/^(.+) - Topic$/)?.[1];
  return {
    name: artist ? `${artist} - ${name}` : name,
    author: artist ?? channel,
    url: url.href,
    seconds: 0,
    duration: "Unknown",
    thumbnail: thumbnail ?? null,
    requestedBy,
  };
}

/** An uploaded file, or a link that leads straight to one. */
function fromFile(url, requestedBy, name = new URL(url).pathname) {
  return { songs: [{ name: nameOf(name), author: "", url, seconds: 0, duration: "Unknown", thumbnail: null, direct: true, requestedBy }] };
}

function isPlaylistLink(url) {
  const parts = url.pathname.split("/").filter(Boolean);
  if (/bandcamp\.com$/.test(url.hostname)) return parts[0] !== "track";
  if (/mixcloud\.com$/.test(url.hostname)) return parts.length !== 2;
  return (
    url.pathname === "/playlist" || url.pathname.includes("/sets/") || (url.searchParams.has("list") && !url.searchParams.has("v") && !/youtu\.be$/.test(url.hostname))
  );
}

async function fromLink(url, requestedBy) {
  const isPlaylist = isPlaylistLink(url);
  const isYouTube = YOUTUBE_HOSTS.test(url.hostname);
  if (isYouTube && !isPlaylist) {
    try {
      return { songs: [await fromPreview(url, requestedBy)] };
    } catch (error) {
      console.error("[music] YouTube preview:", error.message); // some videos have none
    }
  }
  let data;
  try {
    data = await ytdlp.info(url.href, isPlaylist ? ["--flat-playlist", "--playlist-end", String(MAX_PLAYLIST)] : ["--no-playlist"]);
  } catch (error) {
    if (!error.blocked || !isYouTube) throw error;
    console.error(`[music] ${url.href}: ${error.message}`);
    if (isPlaylist) throw new UserError("YouTube is refusing this server right now, so I cannot open that playlist. A Spotify playlist may still work.");
    throw new UserError("YouTube is refusing this server right now, so I cannot open that video. Please try a SoundCloud link.");
  }
  if (!data.entries) return { songs: [toSong(data, requestedBy)] };
  const songs = data.entries.filter(isPlayable).map((entry) => toSong(entry, requestedBy));
  return { songs, playlist: { name: data.title ?? "Playlist", thumbnail: data.thumbnails?.at(-1)?.url ?? songs[0]?.thumbnail } };
}

const parseUrl = (text) => {
  try {
    const url = new URL(text.trim().replace(/^<|>$/g, ""));
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null;
  }
};

/**
 * @returns {Promise<{ songs: object[], playlist?: { name: string, thumbnail?: string } } | null>}
 *   null when the text is not a link and has to be searched
 */
async function resolve(text, requestedBy) {
  const url = parseUrl(text);
  if (!url) return null;
  let result;
  if (url.hostname === "open.spotify.com") result = await fromSpotify(url, requestedBy);
  else if ([YOUTUBE_HOSTS, SOUNDCLOUD_HOSTS, OTHER_HOSTS].some((hosts) => hosts.test(url.hostname))) result = await fromLink(url, requestedBy);
  else if (isAudioFile(url.pathname)) result = fromFile(url.href, requestedBy);
  // yt-dlp must not open other sites, because members could make it open private addresses of the bot's network.
  else throw new UserError("I can only play links from YouTube, Spotify, SoundCloud, Bandcamp and Mixcloud, and links to audio files such as .mp3.");
  if (!result.songs.length) throw new UserError("There are no playable songs in that link.");
  return result;
}

/** Searches YouTube, or SoundCloud when YouTube refuses to answer. */
async function search(text, limit = 10, requestedBy = null) {
  const run = async (provider) => {
    const data = await ytdlp.info(`${provider}${limit}:${text}`, ["--flat-playlist"]);
    return (data.entries ?? []).filter(isPlayable).map((entry) => toSong(entry, requestedBy));
  };
  try {
    const songs = await run("ytsearch");
    if (songs.length) return songs;
  } catch (error) {
    console.error("[music] YouTube search failed:", error.message);
  }
  return retryOnce(() => run("scsearch"));
}

module.exports = { resolve, findLength, fromFile, search, cleanName, parseUrl, UserError };
