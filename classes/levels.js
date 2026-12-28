// Message levels. Uses the same collection and formula as the old discord-xp package,
// so levels that members already earned are kept.
const { Schema, model } = require("mongoose");

const Levels = model(
  "Levels",
  new Schema({
    userID: String,
    guildID: String,
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now },
  })
);

const xpFor = (level) => level * level * 100;
const levelFor = (xp) => Math.floor(0.1 * Math.sqrt(xp));

/** Adds XP and returns true when the member reached a new level. */
async function appendXp(userID, guildID, xp) {
  const user = await Levels.findOneAndUpdate(
    { userID, guildID },
    { $inc: { xp }, $set: { lastUpdated: new Date() } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  const level = levelFor(user.xp);
  if (level === user.level) return false;
  await Levels.updateOne({ _id: user._id }, { $set: { level } });
  return level > user.level;
}

async function fetch(userID, guildID) {
  const user = await Levels.findOne({ userID, guildID }).lean();
  const position = user ? (await Levels.countDocuments({ guildID, xp: { $gt: user.xp } })) + 1 : null;
  return { userID, guildID, xp: user?.xp ?? 0, level: user?.level ?? 0, position };
}

const fetchLeaderboard = (guildID, limit = 10) => Levels.find({ guildID }).sort({ xp: -1 }).limit(limit).lean();

module.exports = { xpFor, levelFor, appendXp, fetch, fetchLeaderboard };
