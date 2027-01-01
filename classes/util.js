const colors = require("./colors.json");

const truncate = (text, max) => {
  const string = String(text ?? "");
  return string.length > max ? `${string.slice(0, max - 1)}…` : string;
};

const chunk = (array, size) => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) chunks.push(array.slice(i, i + size));
  return chunks;
};

const random = (array) => array[Math.floor(Math.random() * array.length)];

const shuffle = (array) => {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** 3725 -> "1:02:05" */
const formatSeconds = (total) => {
  const seconds = Math.max(0, Math.floor(total || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

/** 93784000 -> "1 day, 2 hours, 3 minutes, 4 seconds" */
const formatDuration = (milliseconds) => {
  let seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const parts = [];
  for (const [name, size] of [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]]) {
    const amount = Math.floor(seconds / size);
    seconds %= size;
    if (amount) parts.push(`${amount} ${name}${amount === 1 ? "" : "s"}`);
  }
  return parts.join(", ") || "0 seconds";
};

/** Splits "a,b" style emoji strings and returns the custom emojis in a text. */
const parseCustomEmojis = (text) =>
  [...String(text).matchAll(/<(a?):(\w{2,32}):(\d{17,20})>/g)].map(([, animated, name, id]) => ({
    name,
    id,
    animated: Boolean(animated),
    url: `https://cdn.discordapp.com/emojis/${id}.${animated ? "gif" : "png"}`,
  }));

/** URL of the picture for a normal (unicode) emoji, or null when the text is not one. */
const unicodeEmojiUrl = (text) => {
  const [emoji] = String(text).match(/\p{RGI_Emoji}/v) ?? [];
  if (!emoji) return null;
  const points = [...emoji].map((char) => char.codePointAt(0).toString(16));
  const code = (points.includes("200d") ? points : points.filter((point) => point !== "fe0f")).join("-");
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/${code}.png`;
};

/** "red", "ff0000" or "#ff0000" -> "#ff0000"; null for anything else */
const parseColor = (text) => {
  const value = String(text ?? "").trim().toLowerCase();
  if (Object.hasOwn(colors, value.replace(/\s/g, ""))) return colors[value.replace(/\s/g, "")];
  const hex = value.match(/^#?([\da-f]{6}|[\da-f]{3})$/)?.[1];
  if (!hex) return null;
  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex}`;
};

/** The words of a command for use in a picture, with names instead of the codes of mentions and custom emojis. */
const pictureText = (message, args) =>
  args
    .join(" ")
    .replace(/<@!?(\d+)>/g, (code, id) => {
      const name = message.mentions.members?.get(id)?.displayName ?? message.mentions.users.get(id)?.displayName;
      return name ? `@${name}` : code;
    })
    .replace(/<@&(\d+)>/g, (code, id) => (message.mentions.roles?.has(id) ? `@${message.mentions.roles.get(id).name}` : code))
    .replace(/<#(\d+)>/g, (code, id) => (message.mentions.channels?.has(id) ? `#${message.mentions.channels.get(id).name}` : code))
    .replace(/<a?:(\w+):\d+>/g, ":$1:");

const isOwner = (userId) =>
  String(process.env.ownerid ?? "").split(/[\s,]+/).filter(Boolean).includes(userId);

module.exports = {
  truncate, chunk, random, shuffle, formatSeconds, formatDuration, parseCustomEmojis, unicodeEmojiUrl, parseColor, pictureText, isOwner,
};
