const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/anti-alt");

module.exports = {
  name: "antialt",
  description: "Enables/Disables Anti Alt Account System",
  usage: "<prefix> antialt enable <days> <ban/kick/warn> #log-channel, or <prefix> antialt disable",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Guild: message.guild.id };
    const option = args[0]?.toLowerCase();
    const embed = new EmbedBuilder().setTimestamp();

    if (option === "enable") {
      const days = Number(args[1]);
      const action = args[2]?.toLowerCase();
      const channel = message.mentions.channels.first();
      if (!(days > 0)) return message.channel.send("Please tell me the minimum age of the account in days");
      if (!["ban", "kick", "warn"].includes(action)) {
        return message.channel.send("Please provide the action to take when alt detected, **ban** or **kick** or **warn** ");
      }
      if (!channel) return message.channel.send("Please provide a channel for me to give a log of the alt account");
      await Schema.updateOne(key, { $set: { Option: action, Channel: channel.id, Days: String(days) } }, { upsert: true });
      embed
        .setTitle(":white_check_mark: Enabled Anti Alt System for this server")
        .setColor("Green")
        .setDescription(`${message.author.tag} has enabled the anti-alt system!`);
    } else if (option === "disable") {
      const { deletedCount } = await Schema.deleteMany(key);
      if (!deletedCount) return message.channel.send("Anti Alt was never enabled in this server");
      embed
        .setTitle(":white_check_mark: Disabled Anti Alt System for this server")
        .setColor("Red")
        .setDescription(`${message.author.tag} has disabled the anti-alt system!`);
    } else {
      embed
        .setTitle("Options for anti alt system")
        .setDescription("`<prefix> antialt enable <days> <ban/kick/warn> #log-channel` To enable the anti-alt system\n`<prefix> antialt disable` To disable the anti-alt system")
        .setColor("Red");
    }
    await message.channel.send({ embeds: [embed] });
  },
};
