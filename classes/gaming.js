// Shared by the League of Legends and Valorant commands.
const { EmbedBuilder } = require("discord.js");
const { truncate } = require("./util");

const NOTICE = "Not endorsed by Riot Games";

/** An answer for the member, not a problem of the bot. */
class GameError extends Error {}

const card = (color) => new EmbedBuilder().setColor(color).setFooter({ text: NOTICE });

const reply = (message, embed) => message.reply({ embeds: [embed], allowedMentions: { parse: [], repliedUser: false } });

/** Runs a command and shows a GameError as a red message. */
const guarded = (run) => async (message, args) => {
  try {
    return await run(message, args);
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return reply(message, new EmbedBuilder().setColor("#ED4245").setDescription(truncate(error.message, 2000)));
  }
};

/** Remembers the result of a slow lookup for some time. Failed lookups are tried again. */
function remember(minutes, load) {
  const saved = new Map();
  return (key = "") => {
    const old = saved.get(key);
    if (old && old.until > Date.now()) return old.value;
    if (saved.size > 500) saved.delete(saved.keys().next().value);
    const value = load(key);
    saved.delete(key);
    saved.set(key, { value, until: Date.now() + minutes * 60_000 });
    value.catch(() => { if (saved.get(key)?.value === value) saved.delete(key); });
    return value;
  };
}

const normalise = (text) => text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");

/** Exact name first, then a name that starts with or contains the text. */
function findByName(entries, text, nameOf = (entry) => entry.name) {
  const query = normalise(text);
  if (!query) return undefined;
  const names = entries.map((entry) => [normalise(nameOf(entry)), entry]);
  return (names.find(([name]) => name === query) ?? names.find(([name]) => name.startsWith(query)) ?? names.find(([name]) => name.includes(query)))?.[1];
}

/** Turns the HTML of the game texts into plain text. */
const plain = (html) =>
  String(html ?? "")
    .replace(/<br\s*\/?>|<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/%i:\w+%\s*/g, "") // names of small pictures
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n{2,}/g, "\n")
    .trim();

module.exports = { GameError, NOTICE, card, findByName, guarded, plain, remember, reply };
