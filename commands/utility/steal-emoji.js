const { EmbedBuilder } = require("discord.js");
const { parseCustomEmojis } = require("../../classes/util");

module.exports = {
  name: "steal-emoji",
  description: "Steals Emojis(Nitro Required to Steal)",
  usage: "<emoji> <name>",
  permission: "ManageGuildExpressions",
  async execute(message, args) {
    const [emoji] = parseCustomEmojis(args[0] ?? "");
    if (!emoji) return message.channel.send("Please specify some emoji to steal");
    const name = args[1]?.replace(/\W/g, "") ?? emoji.name;
    if (name.length < 2 || name.length > 32) return message.channel.send("Emoji name length must be between 2 and 32 characters");
    const added = await message.guild.emojis.create({ attachment: emoji.url, name });
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Emoji Added")
          .setDescription(`Emoji **${name}** was added`)
          .setThumbnail(added.imageURL())
          .setTimestamp()
          .setColor("Random"),
      ],
    });
  },
};
