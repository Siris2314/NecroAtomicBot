const Blacklist = require("../../schemas/blacklist-server");
const { isOwner } = require("../../classes/util");

module.exports = {
  name: "blacklist-add",
  description: "Adds Servers to Blacklist the Bot, causes commands to stop working in that set server(Owner Only)",
  usage: "<server id>",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    const [id] = args;
    if (!id) return message.channel.send("Please specify a server id to blacklist");
    if (!client.guilds.cache.has(id)) return message.channel.send("I am not in that server");
    if (await Blacklist.exists({ Server: id })) return message.channel.send("Server has already been blacklisted");
    await Blacklist.create({ Server: id });
    return message.channel.send(`Blacklisted Server ${id}`);
  },
};
