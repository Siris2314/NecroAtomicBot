const { isOwner } = require("../../classes/util");

module.exports = {
  name: "simjoin",
  description: "Simulates a Member Joining Server(Owner Only)",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    client.emit("guildMemberAdd", message.member);
    return message.channel.send("Simulated Join Success");
  },
};
