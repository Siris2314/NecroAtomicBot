const { isOwner } = require("../../classes/util");

module.exports = {
  name: "guildcreate",
  description: "Simulates Guild Create Events(Owner Only)",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    client.emit("guildCreate", message.guild);
    return message.channel.send("Guild Create Event Simulation Success");
  },
};
