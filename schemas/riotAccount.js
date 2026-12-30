const mongoose = require("mongoose");

// The Riot ID that a member saved, so that they do not have to type it every time.
const schema = new mongoose.Schema({
  User: { type: String, unique: true },
  Name: String,
  Tag: String,
  Region: String,
});

module.exports = mongoose.model("riotAccount", schema);
