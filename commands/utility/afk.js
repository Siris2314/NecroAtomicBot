const { EmbedBuilder } = require("discord.js");
const Afk = require("../../schemas/afk");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "afk",
  description: "AFK System",
  usage: "[reason]",
  async execute(message, args) {
    const reason = truncate(args.join(" ") || "No reason", 1000);
    await Afk.updateOne(
      { Guild: message.guild.id, Member: message.author.id },
      { $set: { Content: reason, TimeAgo: String(Date.now()) } },
      { upsert: true }
    );
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${message.author.tag} is now afk`)
          .setDescription(`\`\`\`${reason.replaceAll("`", "'")}\`\`\``)
          .setColor("Random")
          .setThumbnail(message.author.displayAvatarURL())
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
