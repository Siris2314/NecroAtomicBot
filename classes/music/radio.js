// Finds radio stations in the free directory of radio-browser.info.
const dns = require("node:dns/promises");
const { getJSON } = require("../http");

const FALLBACK = ["de1.api.radio-browser.info", "de2.api.radio-browser.info", "fi1.api.radio-browser.info"];

/** The directory runs on several servers, and asks programs to look them up and to spread their requests. */
async function servers() {
  const found = await dns.resolveSrv("_api._tcp.radio-browser.info").catch(() => []);
  const names = found.map(({ name }) => name).filter((name) => name.endsWith(".radio-browser.info"));
  return (names.length ? names : FALLBACK).sort(() => Math.random() - 0.5).slice(0, 3);
}

async function ask(query) {
  let problem;
  for (const server of await servers()) {
    try {
      return await getJSON(`https://${server}/json/stations/search`, {
        query: { hidebroken: true, order: "clickcount", reverse: true, limit: 30, ...query },
        headers: { "User-Agent": "DiscordMusicBot/1.0" },
        timeout: 8_000,
      });
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
}

function toSong(station, requestedBy) {
  const url = station.url_resolved || station.url;
  return {
    name: `${station.name.trim()}${station.countrycode ? ` (${station.countrycode})` : ""}`,
    author: "",
    url,
    seconds: 0,
    duration: "LIVE",
    thumbnail: /^https?:\/\//.test(station.favicon) && URL.canParse(station.favicon) ? station.favicon : null,
    direct: true,
    live: true,
    requestedBy,
  };
}

/** Searches by the name of the station first, and then by genre. */
async function searchStations(text, limit = 10, requestedBy = null) {
  const [byName, byTag] = await Promise.all([ask({ name: text }), ask({ tag: text.toLowerCase() })]);
  const songs = new Map();
  for (const station of [...byName, ...byTag]) {
    // Stations in HLS format are playlists of small files, which the player for direct addresses does not read.
    if (station.hls || !station.name?.trim() || !URL.canParse(station.url_resolved || station.url)) continue;
    const song = toSong(station, requestedBy);
    if (!songs.has(song.url)) songs.set(song.url, song);
  }
  return [...songs.values()].slice(0, limit);
}

module.exports = { searchStations };
