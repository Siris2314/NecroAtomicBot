const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/antiraid");

module.exports = {
  name: "antiraid",
  description: "Enables anti-raid, allowing to counter raids by instantly kicking members who join",
  usage: "<prefix> antiraid enable/disable",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Guild: message.guild.id };
    const option = args[0]?.toLowerCase();
    if (option !== "enable" && option !== "disable") return message.channel.send("Please enter either **enable** or **disable**");
    if (!message.guild.members.me.permissions.has("KickMembers")) return message.reply("I do not have the permission `KICK_MEMBERS`");

    const enable = option === "enable";
    const isOn = Boolean(await Schema.exists(key));
    if (isOn === enable) return message.channel.send(`Anti-raidmode is already ${option}d`);
    if (enable) await Schema.create(key);
    else await Schema.deleteMany(key);
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`:white_check_mark: Anti-Raid Mode ${enable ? "Enabled" : "Disabled"}`)
          .setThumbnail(message.guild.iconURL())
          .setDescription(`${message.author.username} has ${option}d Anti-Raid`)
          .setFooter({ text: message.guild.name })
          .setTimestamp(),
      ],
    });
  },
};
