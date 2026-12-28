const Guild = require("../schemas/Guild");
const { sendHelp } = require("../classes/helpmenu");

module.exports = {
  name: "help",
  description: "Shows all available bot commands.",
  usage: "[category or command]",
  async execute(message, args, client) {
    const data = await Guild.findOne({ guildID: message.guild.id }).lean();
    return sendHelp({
      client, member: message.member, prefix: data?.prefix ?? process.env.prefix ?? "!necro", query: args.join(" "),
      send: (payload) => message.channel.send(payload),
    });
  },
};
