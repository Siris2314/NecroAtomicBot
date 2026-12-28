const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/autorole");
const { roleProblem } = require("../../classes/target");

module.exports = {
  name: "setautorole",
  description: "Sets a system to give role when a user joins",
  usage: "<prefix> setautorole @role enable, or <prefix> setautorole disable",
  permission: "Administrator",
  async execute(message, args, client) {
    const key = { Guild: message.guild.id };
    const option = args.find((arg) => /^(enable|disable)$/i.test(arg))?.toLowerCase();
    const embed = new EmbedBuilder().setTimestamp().setColor("Red");
    if (option === "enable") {
      const role = message.mentions.roles.first();
      const error = roleProblem(message.member, role);
      if (error) {
        embed.setTitle(":x: Set Role Error").setDescription(error);
      } else {
        await Schema.updateOne(key, { $set: { Role: role.id } }, { upsert: true });
        embed
          .setTitle(":white_check_mark: Enabled Autorole System")
          .setColor("Green")
          .setDescription(`${message.author.tag} has enabled the autorole system! New members get ${role}`);
      }
    } else if (option === "disable") {
      const { deletedCount } = await Schema.deleteMany(key);
      if (!deletedCount) return message.channel.send("Autorole was never enabled in this server");
      embed.setTitle(":white_check_mark: Disabled Autorole System").setDescription(`${message.author.tag} has disabled the autorole system!`);
    } else {
      embed
        .setTitle("Options for auto-role system")
        .setDescription("`<prefix> setautorole @role enable` To enable the auto-role system\n`<prefix> setautorole disable` To disable the auto-role system");
    }
    await message.channel.send({ embeds: [embed] });
  },
};
