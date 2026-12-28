// Downloads and runs yt-dlp. YouTube changes often, so the program is kept up to date
// automatically: once a day the local copy is compared with the latest release.
const { spawn, spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const { existsSync, mkdtempSync, rm } = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { forYtDlp } = require("../certificates");
const { getBuffer, getText } = require("../http");

const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
const RELEASE = "https://github.com/yt-dlp/yt-dlp/releases/latest/download";
const DAY = 24 * 60 * 60_000;

const ASSET = (() => {
  if (process.platform === "win32") return "yt-dlp.exe";
  if (process.platform === "darwin") return "yt-dlp_macos";
  const musl = !process.report.getReport().header.glibcVersionRuntime;
  return `yt-dlp_${musl ? "musllinux" : "linux"}${process.arch === "arm64" ? "_aarch64" : ""}`;
})();
const BINARY = path.join(DATA_DIR, "bin", ASSET);

const sha256 = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");
let checkedAt = 0;
let pending = null;

async function update() {
  const sums = await getText(`${RELEASE}/SHA2-256SUMS`);
  const expected = sums.split("\n").map((line) => line.trim().split(/\s+/)).find(([, name]) => name === ASSET)?.[0];
  if (!expected) throw new Error(`yt-dlp has no download called ${ASSET}`);
  if (existsSync(BINARY) && sha256(await fs.readFile(BINARY)) === expected) return;

  const binary = await getBuffer(`${RELEASE}/${ASSET}`, { timeout: 5 * 60_000 });
  if (sha256(binary) !== expected) throw new Error("The yt-dlp download is damaged (wrong checksum)");
  await fs.mkdir(path.dirname(BINARY), { recursive: true });
  const temporary = `${BINARY}.${process.pid}.tmp`;
  await fs.writeFile(temporary, binary, { mode: 0o755 });
  await fs.rename(temporary, BINARY);
  console.log("[music] yt-dlp is up to date");
}

/** Makes sure yt-dlp is present and returns its path. */
async function ensure() {
  if (process.env.YTDLP_PATH) return path.resolve(process.env.YTDLP_PATH);
  if (Date.now() - checkedAt > DAY) {
    pending ??= update()
      .then(() => { checkedAt = Date.now(); })
      .catch((error) => {
        if (!existsSync(BINARY)) throw error;
        checkedAt = Date.now() - DAY + 60 * 60_000; // keep the old copy and try again in an hour
        console.error("[music] Could not update yt-dlp:", error.message);
      })
      .finally(() => { pending = null; });
    // Only the very first download has to be waited for.
    if (!existsSync(BINARY)) await pending;
    else pending.catch(() => {});
  }
  return BINARY;
}

function baseArgs() {
  const cookies = path.resolve(process.env.YTDLP_COOKIES || path.join(DATA_DIR, "cookies.txt"));
  return [
    "--ignore-config", "--no-warnings", "--no-progress",
    "--js-runtimes", `node:${process.execPath}`,
    "--cache-dir", path.join(DATA_DIR, "cache"),
    ...(existsSync(cookies) ? ["--cookies", cookies] : []),
  ];
}

class YtDlpError extends Error {
  constructor(stderr) {
    const line = stderr.split("\n").findLast((text) => text.startsWith("ERROR:")) ?? stderr.trim().split("\n").at(-1);
    super((line || "yt-dlp failed").replace(/^ERROR:\s*/, "").slice(0, 500));
    this.blocked = /not a bot|HTTP Error (403|429)|rate.?limit|unable to (connect|download)/i.test(stderr);
  }
}

/** Runs yt-dlp and returns the metadata it prints. */
async function info(target, args = []) {
  const binary = await ensure();
  const { args: trust, env } = forYtDlp();
  return new Promise((resolve, reject) => {
    const child = spawn(binary, [...baseArgs(), ...trust, "-J", ...args, "--", target], {
      env, stdio: ["ignore", "pipe", "pipe"], timeout: 60_000, windowsHide: true,
    });
    lowerPriority(child);
    const out = [];
    let stderr = "";
    child.stdout.on("data", (data) => out.push(data));
    child.stderr.on("data", (data) => { stderr += data; });
    child.on("error", reject);
    child.on("close", (code) => {
      try {
        const data = JSON.parse(Buffer.concat(out).toString());
        if (data) return resolve(data);
      } catch { /* reported below */ }
      reject(new YtDlpError(stderr || `yt-dlp stopped with code ${code}`));
    });
  });
}

/** Path of ffmpeg: FFMPEG_PATH, the installed program, or the copy from the ffmpeg-static package. */
const ffmpegPath = (() => {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  if (!spawnSync("ffmpeg", ["-version"], { stdio: "ignore", windowsHide: true }).error) return "ffmpeg";
  try {
    return require("ffmpeg-static");
  } catch {
    console.error("[music] ffmpeg was not found. Install it, or set FFMPEG_PATH.");
    return "ffmpeg";
  }
})();

/**
 * Streams a URL, or the first one of a list that works, as raw 48 kHz stereo audio.
 * Resolves when the first audio arrives, rejects when there is none.
 * @returns {Promise<{ stream: import("node:stream").Readable, stop: () => void }>}
 */
async function stream(target, { args = [], format = "bestaudio[acodec=opus]/bestaudio/best" } = {}) {
  const binary = await ensure();
  const { args: trust, env } = forYtDlp();
  // Songs that come in pieces are put together in the working folder, under the same names every time.
  // yt-dlp also unpacks itself into the temporary folder.
  const folder = mkdtempSync(path.join(os.tmpdir(), "necro-music-"));
  const source = spawn(
    binary,
    [...baseArgs(), ...trust, "--quiet", "--no-playlist", "-f", format, ...args, "-o", "-", "--", ...[target].flat()],
    {
      cwd: folder,
      env: { ...env, TMPDIR: folder, TEMP: folder, TMP: folder },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );
  lowerPriority(source);
  const decoder = spawn(
    ffmpegPath,
    ["-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-vn", "-f", "s16le", "-ar", "48000", "-ac", "2", "pipe:1"],
    { stdio: ["pipe", "pipe", "pipe"], windowsHide: true }
  );
  const stop = () => {
    // SIGKILL would only reach the program that unpacks yt-dlp, and leave yt-dlp itself running.
    source.kill("SIGTERM");
    source.stdout.destroy();
    decoder.kill("SIGKILL");
  };

  const cleanUp = () => rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }, () => {});
  source.once("close", cleanUp);
  source.once("error", cleanUp);

  let stderr = "";
  source.stderr.on("data", (data) => { stderr = (stderr + data).slice(-8000); });
  let decoderError = "";
  decoder.stderr.on("data", (data) => { decoderError = (decoderError + data).slice(-2000); });
  source.stdout.on("error", () => {});
  decoder.stdin.on("error", () => {}); // closed early when a song is skipped
  source.stdout.pipe(decoder.stdin);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error("The song took too long to load")), 60_000);
    const fail = (error) => {
      clearTimeout(timer);
      stop();
      reject(error);
    };
    source.once("error", fail);
    decoder.once("error", fail);
    decoder.stdout.once("readable", () => {
      if (!decoder.stdout.readableLength) return; // ended without audio: "close" reports the reason
      clearTimeout(timer);
      const [, duration, title] = stderr.match(/^FOUND (\S+) (.+)$/m) ?? [];
      resolve({ stream: decoder.stdout, stop, found: title ? { title, duration } : null });
    });
    decoder.once("close", () => {
      // stderr of yt-dlp can arrive a moment after ffmpeg has stopped
      setTimeout(() => fail(new YtDlpError(stderr || decoderError)), 200);
    });
  });
}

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
 * another version that was not asked for. SoundCloud's own order decides between similar ones.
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

/**
 * Plays the best match on SoundCloud, skipping songs that are protected or only offered as a 30 second preview.
 * @param {string} text artist and title
 * @param {number} [seconds] length of the song, when it is known
 */
async function streamFromSoundCloud(text, seconds = 0) {
  const { entries = [] } = await retryOnce(() => info(`scsearch10:${text}`, ["--flat-playlist"]));
  const urls = rank(entries.filter((entry) => entry?.url), text, seconds).map((entry) => entry.url);
  if (!urls.length) throw new Error("SoundCloud does not have this song either");
  // yt-dlp goes through the list and stops after the first song that it can play.
  // With "-o -" it prints to stderr, so the title does not end up in the audio.
  return stream(urls, {
    args: ["--ignore-errors", "--max-downloads", "1", "--print", "before_dl:FOUND %(duration_string|Unknown)s %(title)s"],
    format: "bestaudio[format_id!*=preview]/best[format_id!*=preview]",
  });
}

/** Lets the bot itself go first on a small server, because Discord waits only 3 seconds for an answer. */
function lowerPriority(child) {
  try {
    if (child.pid) os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch { /* not allowed here, or already stopped */ }
}

module.exports = { ensure, info, stream, streamFromSoundCloud, rank, retryOnce, ffmpegPath, DATA_DIR, YtDlpError };
