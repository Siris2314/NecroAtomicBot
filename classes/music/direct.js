// Plays audio files and radio stations straight from their address, without yt-dlp.
const { spawn } = require("node:child_process");
const { createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { ffmpegPath } = require("./ytdlp");
const { openPublic } = require("../http");

const MAX_SIZE = 200 * 1024 * 1024;
const START_TIME = 60_000;
const AUDIO_FILE = /\.(mp3|m4a|m4b|aac|flac|wav|ogg|oga|opus|weba|webm|mp4|mov|wma|aiff?)$/i;
// Playlist formats are left out, because they could make ffmpeg open other addresses or files.
const FORMATS = "mp3,aac,flac,wav,ogg,mov,matroska,asf,aiff";

const isAudioFile = (name) => AUDIO_FILE.test(name);

/** "my_song%20(1).mp3" -> "my song (1)" */
function nameOf(file) {
  let name = file;
  try {
    name = decodeURIComponent(file);
  } catch { /* keep it as it is */ }
  return name.split("/").at(-1).replace(AUDIO_FILE, "").replace(/_+/g, " ").trim() || "Audio file";
}

/** Reads the length and the tags that ffmpeg prints about a file. */
function readDetails(log) {
  const input = log.split(/^Output #/m)[0];
  const [, hours, minutes, seconds] = input.match(/Duration: (\d+):(\d+):(\d+)/) ?? [];
  const tag = (name) => input.match(new RegExp(`^ {2,6}${name}\\s*: (.+)$`, "im"))?.[1].trim();
  return {
    seconds: hours ? Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) : 0,
    title: tag("title"),
    artist: tag("artist"),
  };
}

const limitSize = (max) => {
  let size = 0;
  return new Transform({
    transform(part, _, done) {
      size += part.length;
      done(size > max ? new Error("That file is too big") : null, part);
    },
  });
};

/**
 * Streams a file or a radio station as raw 48 kHz stereo audio.
 * Files are saved first, because some formats keep the information that is needed to play them at their end.
 * @param {string} url
 * @param {{ live?: boolean }} [options] live: the stream has no end
 * @returns {Promise<{ stream: Readable, stop: () => void, details: { seconds: number, title?: string, artist?: string } }>}
 */
async function streamDirect(url, { live = false } = {}) {
  const aborter = new AbortController();
  const timer = setTimeout(() => aborter.abort(new Error("The address took too long to answer")), START_TIME);
  let folder;
  let decoder;
  const cleanUp = () => {
    clearTimeout(timer);
    if (folder) fs.rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch(() => {});
  };
  const stop = () => {
    aborter.abort();
    decoder?.kill("SIGKILL");
  };

  try {
    const response = await openPublic(url, { signal: aborter.signal });
    if (!response.body) throw new Error("The address sent nothing");
    const body = Readable.fromWeb(response.body);
    body.on("error", () => {}); // stopped, or the connection was lost: ffmpeg ends as well
    let input = "pipe:0";
    if (!live) {
      folder = await fs.mkdtemp(path.join(os.tmpdir(), "necro-music-"));
      input = path.join(folder, "audio");
      await pipeline(body, limitSize(MAX_SIZE), createWriteStream(input));
    }

    decoder = spawn(
      ffmpegPath,
      [
        "-hide_banner", "-nostats", "-protocol_whitelist", live ? "pipe" : "file", "-format_whitelist", FORMATS,
        "-i", input, "-vn", "-f", "s16le", "-ar", "48000", "-ac", "2", "pipe:1",
      ],
      { stdio: [live ? "pipe" : "ignore", "pipe", "pipe"], windowsHide: true }
    );
    let log = "";
    decoder.stderr.on("data", (data) => { if (log.length < 50_000) log += data; });
    if (live) {
      decoder.stdin.on("error", () => {});
      body.pipe(decoder.stdin);
    }
    return await new Promise((resolve, reject) => {
      aborter.signal.addEventListener("abort", () => reject(aborter.signal.reason), { once: true });
      decoder.once("error", reject);
      decoder.once("close", () => {
        reject(new Error("There is no audio that I can play at that address"));
        cleanUp();
        aborter.abort();
      });
      decoder.stdout.once("readable", () => {
        if (!decoder.stdout.readableLength) return; // ended without audio
        clearTimeout(timer);
        resolve({ stream: decoder.stdout, stop, details: readDetails(log) });
      });
    });
  } catch (error) {
    stop();
    cleanUp();
    throw error;
  }
}

module.exports = { streamDirect, isAudioFile, nameOf };
