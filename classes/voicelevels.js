// Time spent in voice channels. Same collections as the old djs-voice package.
const { Schema, model } = require("mongoose");

const Timers = model("djs-voice-timers", new Schema({ User: String, Start: Number, Guild: String }));
const Users = model("djs-voice-users", new Schema({ User: String, Time: Number, Guild: String }));

async function track(oldState, newState) {
  if ((newState.member ?? oldState.member)?.user.bot) return;
  const key = { User: newState.id, Guild: newState.guild.id };

  if (newState.channelId) {
    if (!oldState.channelId) await Timers.updateOne(key, { $set: { Start: Date.now() } }, { upsert: true });
    return;
  }
  if (!oldState.channelId) return;
  const timer = await Timers.findOneAndDelete(key);
  if (timer) await Users.updateOne(key, { $inc: { Time: Date.now() - timer.Start } }, { upsert: true });
}

/** Total voice time in milliseconds. */
const fetchTime = async (User, Guild) => (await Users.findOne({ User, Guild }).lean())?.Time ?? 0;

module.exports = { track, fetchTime };
