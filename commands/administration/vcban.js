const { EmbedBuilder } = require("discord.js");
const { problem } = require("../../classes/moderation");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "vcban",
  description: "Bans members from joining vc",
  usage: "@user",
  permission: "ManageChannels",
  async execute(message, args, client) {
    const target = await findMember(message, args[0]);
    const error = problem(message.member, target, "vcban");
    if (error) return message.channel.send(error);

    let role = message.guild.roles.cache.find((candidate) => candidate.name.toLowerCase() === "antivc");
    if (!role) {
      role = await message.guild.roles.create({ name: "antivc", permissions: [] });
      const channels = message.guild.channels.cache.filter((channel) => channel.isVoiceBased());
      await Promise.allSettled(channels.map((channel) => channel.permissionOverwrites.edit(role, { Connect: false })));
      await message.channel.send("The antivc role has been created!");
    }
    await target.roles.add(role);
    if (target.voice.channel) await target.voice.disconnect();
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Member banned from VC")
          .setDescription(`${target.displayName} is now unable to connect to VC`)
          .setThumbnail(target.user.displayAvatarURL())
          .setColor("Random")
          .setFooter({ text: message.author.username, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
