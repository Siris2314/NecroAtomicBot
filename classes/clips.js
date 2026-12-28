// Short sounds in a voice channel (previews, text to speech, recordings) and recording a member.
const { spawn } = require("node:child_process");
const { createReadStream, createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");
const {
  AudioPlayerStatus, EndBehaviorType, StreamType, VoiceConnectionStatus,
  createAudioPlayer, createAudioResource, entersState, joinVoiceChannel,
} = require("@discordjs/voice");
const prism = require("prism-media");
const { getBuffer } = require("./http");
const { DATA_DIR, ffmpegPath } = require("./music/ytdlp");

const MAX_RECORDING = 5 * 60_000;
const busy = new Set();

/** Why the bot cannot use the member's voice channel right now, or null. */
function voiceProblem(client, member) {
  const { channel } = member.voice;
  if (!channel) return "Must be in VC to use this command";
  if (busy.has(member.guild.id) || client.player.getQueue(member.guild.id)) return "I am already busy in a voice channel. Stop the music first.";
  if (!channel.joinable || !channel.speakable) return "I need the permissions to join and speak in that voice channel.";
  return null;
}

async function withConnection(client, member, options, task) {
  const { guild, voice } = member;
  busy.add(guild.id);
  const connection = joinVoiceChannel({
    channelId: voice.channelId, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, ...options,
  });
  connection.on("error", (error) => console.error("[clips]", error.message));
  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    await task(connection);
  } finally {
    busy.delete(guild.id);
    // Music that was started in the meantime uses the same connection.
    if (!client.player.getQueue(guild.id) && connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
  }
}

/** Plays one sound to the end: a link, a buffer in any audio format, or a stream of raw 48 kHz stereo audio. */
const play = (client, member, source) =>
  withConnection(client, member, {}, async (connection) => {
    const input = typeof source === "string" ? source : Buffer.isBuffer(source) ? "pipe:0" : null;
    const decoder = input
      ? spawn(ffmpegPath, ["-loglevel", "error", "-i", input, "-vn", "-f", "s16le", "-ar", "48000", "-ac", "2", "pipe:1"], { stdio: ["pipe", "pipe", "inherit"], windowsHide: true })
      : null;
    decoder?.on("error", (error) => console.error("[clips]", error.message));
    decoder?.stdin.on("error", () => {});
    if (Buffer.isBuffer(source)) decoder.stdin.end(source);
    const player = createAudioPlayer();
    player.on("error", (error) => console.error("[clips]", error.message));
    connection.subscribe(player);
    player.play(createAudioResource(decoder?.stdout ?? source, { inputType: StreamType.Raw }));
    try {
      await entersState(player, AudioPlayerStatus.Playing, 20_000);
      await entersState(player, AudioPlayerStatus.Idle, MAX_RECORDING + 60_000);
    } finally {
      player.stop(true);
      decoder?.kill("SIGKILL");
    }
  });

/** Recordings belong to the server they were made in. */
const recordingPath = (guildId, name) =>
  path.join(DATA_DIR, "recordings", guildId, `${name.toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "_").slice(0, 50)}.pcm`);

/** Records the member until they are silent for two seconds. */
const record = (client, member, name) =>
  withConnection(client, member, { selfDeaf: false }, async (connection) => {
    const file = recordingPath(member.guild.id, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const audio = connection.receiver.subscribe(member.id, { end: { behavior: EndBehaviorType.AfterSilence, duration: 2_000 } });
    // Silence only counts after the member has said something, so both waits need a limit.
    const limit = setTimeout(() => audio.push(null), MAX_RECORDING);
    const start = setTimeout(() => audio.push(null), 30_000);
    audio.once("data", () => clearTimeout(start));
    try {
      await pipeline(audio, new prism.opus.Decoder({ rate: 48_000, channels: 2, frameSize: 960 }), createWriteStream(file));
    } finally {
      clearTimeout(limit);
      clearTimeout(start);
    }
    if (!(await fs.stat(file)).size) {
      await fs.rm(file);
      throw new Error("No speech was recorded");
    }
  });

const openRecording = async (guildId, name) => {
  const file = recordingPath(guildId, name);
  return (await fs.stat(file).catch(() => null)) ? createReadStream(file) : null;
};

/** Reads a text out as mp3. The service takes 200 characters at a time. */
async function speech(text, language = "en") {
  const parts = [];
  for (let rest = text.trim(); rest; ) {
    let end = rest.length <= 200 ? rest.length : rest.lastIndexOf(" ", 200);
    if (end <= 0) end = 200;
    parts.push(rest.slice(0, end));
    rest = rest.slice(end).trim();
  }
  const query = { ie: "UTF-8", client: "tw-ob", tl: language };
  return Buffer.concat(await Promise.all(parts.map((q) => getBuffer("https://translate.google.com/translate_tts", { query: { ...query, q } }))));
}

module.exports = { openRecording, play, record, speech, voiceProblem };
