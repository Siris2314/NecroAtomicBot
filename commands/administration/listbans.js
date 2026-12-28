const { EmbedBuilder } = require("discord.js");
const paginate = require("../../classes/paginator");
const { chunk } = require("../../classes/util");

const PAGE_SIZE = 25;

module.exports = {
  name: "listbans",
  description: "Lists Banned Users in a Guild",
  permission: "BanMembers",
  async execute(message, args, client) {
    const bans = [...(await message.guild.bans.fetch()).values()];
    if (!bans.length) return message.channel.send("Nobody is banned in this server");
    const pages = chunk(bans, PAGE_SIZE).map((part, page) =>
      new EmbedBuilder()
        .setAuthor({ name: `Banned Members in ${message.guild.name}`, iconURL: message.guild.iconURL() ?? undefined })
        .setDescription(part.map(({ user }, index) => `${page * PAGE_SIZE + index + 1} **${user.username}** | (*${user.id}*)`).join("\n"))
        .setFooter({ text: `Amount: ${bans.length}` })
        .setTimestamp()
        .setColor("Random")
    );
    await paginate(message, pages);
  },
};
