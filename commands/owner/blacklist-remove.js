const Blacklist = require("../../schemas/blacklist-server");
const { isOwner } = require("../../classes/util");

module.exports = {
  name: "blacklist-remove",
  description: "Removes Servers to Blacklist the Bot from(Owner Only)",
  usage: "<server id>",
  async execute(message, args) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    const [id] = args;
    if (!id) return message.channel.send("Please specify a server id to remove the blacklist");
    const { deletedCount } = await Blacklist.deleteMany({ Server: id });
    return message.channel.send(deletedCount ? `Guild ${id} has been removed from blacklist` : "Server does not exist in database");
  },
};
