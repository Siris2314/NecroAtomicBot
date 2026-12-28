const { Schema, model } = require("mongoose");

// Mutes and bans that end at a set time. Kept in the database so that they survive a restart.
module.exports = model(
  "timer",
  new Schema({ Guild: String, User: String, Channel: String, Action: String, EndsAt: Number })
);
