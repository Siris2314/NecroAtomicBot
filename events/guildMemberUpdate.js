const { EmbedBuilder, Events } = require("discord.js");
const Boosts = require("../schemas/boostsystem");
const { boostCard } = require("../classes/welcome");

module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(client, oldMember, newMember) {
    if (oldMember.partial || oldMember.premiumSinceTimestamp || !newMember.premiumSinceTimestamp) return;
    const data = await Boosts.findOne({ Server: newMember.guild.id }).lean();
    const channel = newMember.guild.channels.cache.get(data?.Channel);
    if (!channel) return;
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor("Purple")
          .setAuthor({ name: "Server Boost Increased", iconURL: newMember.guild.iconURL() ?? undefined })
          .setDescription("Thank you for boosting the server!")
          .setImage("attachment://boost.png"),
      ],
      files: [{ attachment: await boostCard(newMember), name: "boost.png" }],
    });
  },
};
