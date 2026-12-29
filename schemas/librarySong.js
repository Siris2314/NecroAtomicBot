const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  Guild: { type: String, index: true },
  Name: String,
  File: String, // name of the file in the folder of the server
  Size: Number,
  Seconds: Number,
  AddedBy: String,
});

module.exports = mongoose.model("librarySong", schema);
