// Songs that the managers of a server uploaded. They are kept on the bot's own disk and only play in that server.
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const Songs = require("../../schemas/librarySong");
const { getPublicFile } = require("../http");
const { formatSeconds, truncate } = require("../util");
const { isAudioFile, nameOf, probe } = require("./direct");
const { isSameSong, withoutNotes, words } = require("./matches");
const { UserError } = require("./resolver");
const { DATA_DIR } = require("./ytdlp");

const MB = 1024 * 1024;
const MAX_FILE = 25 * MB;
const MAX_GUILD = 500 * MB;
const MIN_FREE = 5 * 1024 * MB; // the rest of the server needs room as well

const folderOf = (guildId) => path.join(DATA_DIR, "library", guildId);
const fileOf = (entry) => path.join(folderOf(entry.Guild), entry.File);
const normal = (text) => words(text).join(" ");

const list = (guildId) => Songs.find({ Guild: guildId }).sort({ Name: 1 }).lean();

/** Saves an uploaded file and returns its entry. */
async function add(guildId, { url, name: fileName, size }, userId) {
  if (!isAudioFile(fileName)) throw new UserError("That is not an audio file that I can play. Try an MP3, M4A, WAV, FLAC or OGG file.");
  if (size > MAX_FILE) throw new UserError(`A song in the library can have at most ${MAX_FILE / MB} MB.`);
  const songs = await list(guildId);
  const used = songs.reduce((sum, song) => sum + song.Size, 0);
  if (used + size > MAX_GUILD) throw new UserError(`The library of this server is full (${MAX_GUILD / MB} MB). Remove a song first.`);

  const folder = folderOf(guildId);
  await fs.mkdir(folder, { recursive: true });
  const { bavail, bsize } = await fs.statfs(folder);
  if (bavail * bsize < MIN_FREE) throw new UserError("I am running out of space, so I cannot save more songs right now.");

  const File = `${crypto.randomUUID()}${path.extname(fileName).toLowerCase()}`;
  const target = path.join(folder, File);
  try {
    const data = await getPublicFile(url, { timeout: 60_000, maxSize: MAX_FILE });
    await fs.writeFile(target, data);
    const details = await probe(target);
    if (!details) throw new UserError("I could not find any audio in that file.");
    const Name = truncate(details.title ? [details.artist, details.title].filter(Boolean).join(" - ") : nameOf(fileName), 150);
    if (songs.some((song) => normal(song.Name) === normal(Name) && song.Name.toLowerCase() === Name.toLowerCase())) {
      throw new UserError(`"${Name}" is already in the library.`);
    }
    const entry = { Guild: guildId, Name, File, Size: data.length, Seconds: details.seconds, AddedBy: userId };
    await Songs.create(entry);
    return entry;
  } catch (error) {
    await fs.rm(target, { force: true }).catch(() => {});
    throw error;
  }
}

async function remove(entry) {
  await Songs.deleteOne({ Guild: entry.Guild, File: entry.File });
  await fs.rm(fileOf(entry), { force: true });
}

const toSong = (entry, requestedBy) => ({
  name: entry.Name,
  author: "",
  url: null,
  seconds: entry.Seconds,
  duration: entry.Seconds ? formatSeconds(entry.Seconds) : "Unknown",
  thumbnail: null,
  site: "Library",
  library: entry.File,
  requestedBy,
});

/** Songs whose name contains every word of the text. */
async function search(guildId, text, requestedBy) {
  const wanted = words(text);
  if (!wanted.length) return [];
  const found = (await list(guildId)).filter(({ Name }) => {
    const has = new Set(words(Name));
    return wanted.every((word) => has.has(word));
  });
  return found.map((entry) => toSong(entry, requestedBy));
}

/** The uploaded file for a song from another site, so that the exact version plays. */
async function match(guildId, name) {
  const title = withoutNotes(name).split(/\s[-–—]\s/).slice(1).join(" ");
  return (await list(guildId)).find(
    // Many files are only called like the title, without the artist, or start with a track number.
    ({ Name }) => [Name, Name.replace(/^\d{1,3}[\s.-]+/, "")].some((own) => (title && normal(own) === normal(title)) || isSameSong({ title: own }, name))
  );
}

/** Path of a song that was queued from the library. */
async function pathOf(guildId, file) {
  const entry = await Songs.findOne({ Guild: guildId, File: file }).lean();
  if (!entry) throw new Error("it was removed from the library");
  return fileOf(entry);
}

module.exports = { add, fileOf, list, match, pathOf, remove, search };
