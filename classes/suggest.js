// Finds the commands that a member probably meant after a typing mistake.
const { ApplicationCommandType } = require("discord.js");
const { isOwner } = require("./util");

const simplify = (text) => text.toLowerCase().replace(/[-_\s]/g, "");

/** Number of letters to add, remove, change or swap to turn one word into the other. */
function distance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** Lower is closer; Infinity means that the words are not alike. */
function score(typed, name, strict) {
  const mistakes = distance(typed, name);
  const allowed = strict || Math.min(typed.length, name.length) <= 4 ? 1 : 2;
  if (mistakes <= allowed) return mistakes;
  const [short, long] = [typed, name].sort((a, b) => a.length - b.length);
  return !strict && short.length >= 3 && long.startsWith(short) ? 3 : Infinity;
}

/**
 * Up to three commands that look like the typed text, best first, ready to be shown.
 * Commands that the member may not use are left out.
 * @param {string[]} words what was typed after the prefix
 * @param {{ strict?: boolean }} [options] strict: only one wrong letter, and no slash commands. For prefixes like "!",
 * where the message may be meant for another bot.
 */
function suggest(client, member, prefix, words, { strict = false } = {}) {
  // "set birthday" is also compared as one word with "set-birthday"
  const typed = [...new Set([simplify(words[0] ?? ""), simplify(words.slice(0, 2).join(""))])].filter(Boolean);
  const usable = ({ permission, category }) =>
    (!permission || member.permissions.has(permission)) && (category !== "owner" || isOwner(member.id));

  const start = /[\p{L}\p{N}]$/u.test(prefix) ? `${prefix} ` : prefix; // "!necro level", but "!level"
  const names = new Map();
  for (const command of client.commands.values()) {
    if (usable(command)) names.set(command.name.toLowerCase(), `${start}${command.name}`);
  }
  for (const command of client.slashCommands.values()) {
    const isChat = (command.type ?? ApplicationCommandType.ChatInput) === ApplicationCommandType.ChatInput;
    if (!strict && isChat && usable(command) && !client.commands.has(command.name)) names.set(command.name, `/${command.name}`);
  }

  return [...names]
    .map(([name, text]) => ({ text, score: Math.min(...typed.map((word) => score(word, simplify(name), strict))) }))
    .filter((match) => match.score < Infinity)
    .sort((a, b) => a.score - b.score)
    .filter((match, _, all) => match.score <= all[0].score + 1)
    .slice(0, 3)
    .map(({ text }) => `\`${text}\``);
}

module.exports = { suggest };
