// Counts recent and repeated messages per member and warns, mutes, kicks or bans.
const { PermissionFlagsBits } = require("discord.js");

const DEFAULTS = {
  maxDuplicatesWarning: 6, maxDuplicatesMute: 8, maxDuplicatesKick: 10, maxDuplicatesBan: 12, unMuteTime: 10,
};
const MAX_WINDOW = 5 * 60_000;
const history = new Map(); // "guild:user" -> { messages: [{ time, content, message }], punished: Set }

const ACTIONS = [
  {
    name: "ban", threshold: "banThreshold", duplicates: "maxDuplicatesBan", text: "has been banned for spamming.",
    run: (member) => member.bannable && member.ban({ reason: "Spamming" }),
  },
  {
    name: "kick", threshold: "kickThreshold", duplicates: "maxDuplicatesKick", text: "has been kicked for spamming.",
    run: (member) => member.kickable && member.kick("Spamming"),
  },
  {
    name: "mute", threshold: "muteThreshold", duplicates: "maxDuplicatesMute", text: "has been muted for spamming.",
    run: (member, minutes) =>
      member.moderatable && member.timeout(Math.min(minutes, 28 * 24 * 60) * 60_000, "Spamming"),
  },
  {
    name: "warn", threshold: "warnThreshold", duplicates: "maxDuplicatesWarning", text: "please stop spamming.",
    run: () => true,
  },
];

setInterval(() => {
  for (const [key, entry] of history) {
    if (Date.now() - entry.messages.at(-1).time > MAX_WINDOW) history.delete(key);
  }
}, 60_000).unref();

/** @returns {Promise<boolean>} true when the message was removed */
async function handle(message, settings) {
  if (!message.member || message.member.permissions.has(PermissionFlagsBits.Administrator)) return false;

  const setting = (name) => settings[name] || DEFAULTS[name];
  const window = Math.min(settings.timeInterval || 2000, MAX_WINDOW);
  const key = `${message.guild.id}:${message.author.id}`;
  const now = Date.now();
  const entry = history.get(key) ?? { messages: [], punished: new Set() };
  entry.messages = entry.messages.filter((old) => now - old.time < window);
  if (!entry.messages.length) entry.punished.clear();
  entry.messages.push({ time: now, content: message.content, message });
  history.set(key, entry);

  const total = entry.messages.length;
  const same = message.content ? entry.messages.filter((old) => old.content === message.content).length : 0;

  const action = ACTIONS.find(
    ({ threshold, duplicates }) => (setting(threshold) && total >= setting(threshold)) || same >= setting(duplicates)
  );
  if (!action) return false;

  if (!entry.punished.has(action.name)) {
    entry.punished.add(action.name);
    const done = await Promise.resolve(action.run(message.member, setting("unMuteTime"))).catch(() => false);
    if (done) {
      await message.channel.send({ content: `${message.author}, ${action.text}`, allowedMentions: { users: [message.author.id] } });
    }
  }
  if (settings.removeMessage === false) return false;
  const pending = entry.messages.filter((old) => old.message);
  await Promise.allSettled(pending.map((old) => old.message.delete()));
  for (const old of pending) old.message = null;
  return true;
}

module.exports = { handle };
