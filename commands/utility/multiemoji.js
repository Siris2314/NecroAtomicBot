const { parseCustomEmojis } = require("../../classes/util");

module.exports = {
  name: "multiemoji",
  description: "Adds multiple emotes instead of singular ones",
  usage: "<emojis>",
  permission: "ManageGuildExpressions",
  async execute(message, args) {
    const emojis = parseCustomEmojis(args.join(" "));
    if (!emojis.length) return message.channel.send(":x: | **Provide the emojis to add**");
    const lines = [];
    for (const { url, name } of emojis.slice(0, 20)) {
      try {
        lines.push(`${await message.guild.emojis.create({ attachment: url, name })} added!`);
      } catch (error) {
        lines.push(`:x: | \`${name}\` could not be added: ${error.message}`);
      }
    }
    return message.channel.send(lines.join("\n").slice(0, 2000));
  },
};
