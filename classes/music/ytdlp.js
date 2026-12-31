// Downloads and runs yt-dlp. YouTube changes often, so the program is kept up to date
// automatically: once a day the local copy is compared with the latest release.
const { spawn, spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const { copyFileSync, existsSync, mkdtempSync, rm } = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { PassThrough } = require("node:stream");
const { forYtDlp } = require("../certificates");
const { getBuffer, getText } = require("../http");
const unzip = require("../unzip");

const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
const RELEASE = "https://github.com/yt-dlp/yt-dlp/releases/latest/download";
const DAY = 24 * 60 * 60_000;
const BUFFER = 16 * 1024 * 1024;

const { ASSET, PROGRAM } = (() => {
  if (process.platform === "win32") return { ASSET: "yt-dlp.exe", PROGRAM: "yt-dlp.exe" };
  if (process.platform === "darwin") return { ASSET: "yt-dlp_macos", PROGRAM: "yt-dlp_macos" };
  const musl = !process.report.getReport().header.glibcVersionRuntime;
  const PROGRAM = `yt-dlp_${musl ? "musllinux" : "linux"}${process.arch === "arm64" ? "_aarch64" : ""}`;
  // The single file unpacks itself on every start, which takes seconds on a small server.
  return { ASSET: `${PROGRAM}.zip`, PROGRAM };
})();
const BIN = path.join(DATA_DIR, "bin");
const CACHE = path.join(DATA_DIR, "cache");
const PLUGINS = path.join(__dirname, "yt-dlp-plugins");
const PLAYER_AGE = 3 * DAY; // YouTube replaces its player every few days
const VERSION = /^[\da-f]{16}$/;

const sha256 = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");
const programOf = (version) => path.join(BIN, version, PROGRAM);
let version = null; // name of the folder in BIN that is used: the start of the download's checksum
let checkedAt = 0;
let pending = null;

/** Folders of complete downloads, newest first. */
async function installed() {
  const names = (await fs.readdir(BIN).catch(() => [])).filter((name) => VERSION.test(name) && existsSync(programOf(name)));
  const times = await Promise.all(names.map(async (name) => (await fs.stat(path.join(BIN, name))).mtimeMs));
  return names.map((name, i) => ({ name, time: times[i] })).sort((a, b) => b.time - a.time).map(({ name }) => name);
}

async function update() {
  const sums = await getText(`${RELEASE}/SHA2-256SUMS`);
  const expected = sums.split("\n").map((line) => line.trim().split(/\s+/)).find(([, name]) => name === ASSET)?.[0];
  if (!expected) throw new Error(`yt-dlp has no download called ${ASSET}`);
  const latest = expected.slice(0, 16);
  if (!existsSync(programOf(latest))) {
    const file = await getBuffer(`${RELEASE}/${ASSET}`, { timeout: 5 * 60_000 });
    if (sha256(file) !== expected) throw new Error("The yt-dlp download is damaged (wrong checksum)");
    const temporary = path.join(BIN, `${latest}.${process.pid}.tmp`);
    try {
      await fs.rm(temporary, { recursive: true, force: true });
      await fs.mkdir(temporary, { recursive: true });
      if (ASSET.endsWith(".zip")) await unzip(file, temporary);
      else await fs.writeFile(path.join(temporary, PROGRAM), file, { mode: 0o755 });
      await fs.rename(temporary, path.join(BIN, latest));
    } catch (error) {
      await fs.rm(temporary, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
    console.log("[music] yt-dlp is up to date");
  }
  const previous = version;
  version = latest;
  // The version from before stays until the next update, because songs may still be playing with it.
  await cleanUp([latest, previous]).catch((error) => console.error("[music] Could not clean up yt-dlp:", error.message));
}

/** Deletes old versions, and saved results of players that YouTube has replaced. */
async function cleanUp(keep) {
  for (const folder of [BIN, CACHE]) {
    for (const name of await fs.readdir(folder).catch(() => [])) {
      if (!keep.includes(name)) await fs.rm(path.join(folder, name), { recursive: true, force: true });
    }
  }
  const players = path.join(CACHE, version, "challenge-solver");
  for (const name of await fs.readdir(players).catch(() => [])) {
    const file = path.join(players, name);
    if (Date.now() - (await fs.stat(file)).mtimeMs > PLAYER_AGE) await fs.rm(file, { force: true });
  }
}

/** Makes sure yt-dlp is present and returns its path. */
async function ensure() {
  if (process.env.YTDLP_PATH) return path.resolve(process.env.YTDLP_PATH);
  version ??= (await installed())[0] ?? null;
  if (Date.now() - checkedAt > DAY) {
    pending ??= update()
      .then(() => { checkedAt = Date.now(); })
      .catch((error) => {
        if (!version) throw error;
        checkedAt = Date.now() - DAY + 60 * 60_000; // keep the old copy and try again in an hour
        console.error("[music] Could not update yt-dlp:", error.message);
      })
      .finally(() => { pending = null; });
    // Only the very first download has to be waited for.
    if (!version) await pending;
    else pending.catch(() => {});
  }
  return programOf(version);
}

/** A folder for one run of yt-dlp, which unpacks itself and puts songs together in it. */
function workFolder() {
  const folder = mkdtempSync(path.join(os.tmpdir(), "necro-music-"));
  return { folder, remove: () => rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }, () => {}) };
}

function baseArgs(folder) {
  const saved = path.resolve(process.env.YTDLP_COOKIES || path.join(DATA_DIR, "cookies.txt"));
  // yt-dlp writes to its cookie file when it ends. Each run gets a copy, so that they cannot damage each other's.
  const cookies = path.join(folder, "cookies.txt");
  const hasCookies = existsSync(saved);
  if (hasCookies) copyFileSync(saved, cookies);
  return [
    "--ignore-config", "--no-warnings", "--no-progress",
    "--js-runtimes", `node:${process.execPath}`,
    "--cache-dir", path.join(CACHE, version ?? "custom"),
    "--plugin-dirs", PLUGINS,
    ...(hasCookies ? ["--cookies", cookies] : []),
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
  const { folder, remove } = workFolder();
  return new Promise((resolve, reject) => {
    const child = spawn(binary, [...baseArgs(folder), ...trust, "-J", ...args, "--", target], {
      env, stdio: ["ignore", "pipe", "pipe"], timeout: 60_000, windowsHide: true,
    });
    lowerPriority(child);
    const out = [];
    let stderr = "";
    child.stdout.on("data", (data) => out.push(data));
    child.stderr.on("data", (data) => { stderr += data; });
    child.on("error", reject);
    child.on("close", (code) => {
      remove();
      try {
        const data = JSON.parse(Buffer.concat(out).toString());
        if (data) return resolve(data);
      } catch { /* reported below */ }
      reject(new YtDlpError(stderr || `yt-dlp stopped with code ${code}`));
    });
  }).catch((error) => {
    remove();
    throw error;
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
 * @returns {Promise<{ stream: import("node:stream").Readable, stop: () => void, url?: string, details?: { seconds: number, live: boolean } }>}
 *   `url` is the one that plays
 */
async function stream(target, { args = [], format = "bestaudio[acodec=opus]/bestaudio/best" } = {}) {
  const binary = await ensure();
  const { args: trust, env } = forYtDlp();
  // Songs that come in pieces are put together in the working folder, under the same names every time.
  const { folder, remove } = workFolder();
  const source = spawn(
    binary,
    [...baseArgs(folder), ...trust, "--quiet", "--no-playlist", "-f", format, "--print", "before_dl:PLAYING %(original_url)s %(duration|0)s %(is_live|False)s", ...args, "-o", "-", "--", ...[target].flat()],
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

  source.once("close", remove);
  source.once("error", remove);

  let stderr = "";
  source.stderr.on("data", (data) => { stderr = (stderr + data).slice(-8000); });
  let decoderError = "";
  decoder.stderr.on("data", (data) => { decoderError = (decoderError + data).slice(-2000); });
  source.stdout.on("error", () => {});
  decoder.stdin.on("error", () => {}); // closed early when a song is skipped
  // Most songs fit in here as a whole, so YouTube cannot cut off one that is paused or waits for its turn.
  source.stdout.pipe(new PassThrough({ readableHighWaterMark: BUFFER })).pipe(decoder.stdin);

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
      // With "-o -" yt-dlp prints to stderr, so this does not end up in the audio.
      const [, url, seconds, live] = stderr.match(/^PLAYING (\S+) (\S+) (\S+)$/m) ?? [];
      resolve({ stream: decoder.stdout, stop, url, details: url && { seconds: Math.round(Number(seconds)) || 0, live: live === "True" } });
    });
    decoder.once("close", () => {
      // stderr of yt-dlp can arrive a moment after ffmpeg has stopped
      setTimeout(() => fail(new YtDlpError(stderr || decoderError)), 200);
    });
  });
}

/** Lets the bot itself go first on a small server, because Discord waits only 3 seconds for an answer. */
function lowerPriority(child) {
  try {
    if (child.pid) os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch { /* not allowed here, or already stopped */ }
}

module.exports = { ensure, info, stream, ffmpegPath, DATA_DIR, YtDlpError };
