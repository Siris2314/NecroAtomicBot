const { Events } = require("discord.js");
const { updateStarboard } = require("../classes/starboard");

module.exports = {
  name: Events.MessageReactionRemove,
  execute: (client, reaction) => updateStarboard(client, reaction),
};
