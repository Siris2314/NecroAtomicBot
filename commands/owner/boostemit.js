const { isOwner } = require("../../classes/util");

module.exports = {
  name: "boostemit",
  description: "Simulates Boost Events(Owner Only)",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    // Two copies of the member: one before and one after the boost.
    const before = Object.create(message.member, { premiumSinceTimestamp: { value: null } });
    const after = Object.create(message.member, { premiumSinceTimestamp: { value: Date.now() } });
    client.emit("guildMemberUpdate", before, after);
    return message.channel.send("Boost Update Simulation Success");
  },
};
