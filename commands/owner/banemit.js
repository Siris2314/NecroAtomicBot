const { isOwner } = require("../../classes/util");

module.exports = {
  name: "banemit",
  description: "Simulates Ban Events(Owner Only)",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    client.emit("guildBanAdd", message.member);
    return message.channel.send("Ban Event Simulation Success");
  },
};
