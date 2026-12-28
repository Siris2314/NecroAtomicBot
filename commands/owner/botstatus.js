const { isOwner } = require("../../classes/util");

module.exports = {
  name: "botstatus",
  description: "Change Bot Status(Owner Only)",
  usage: "<text>",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send(":x: Owner Only Command");
    const text = args.join(" ");
    if (!text) return message.channel.send("Please provide the status");
    client.user.setActivity(text.slice(0, 128));
    return message.channel.send({ content: `Bot Status has been set to ${text}`.slice(0, 2000), allowedMentions: { parse: [] } });
  },
};
