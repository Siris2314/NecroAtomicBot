const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, InviteTargetType } = require("discord.js");

const YOUTUBE_TOGETHER = "880218394199220334"; // "Watch Together" by Discord

module.exports = {
  name: "yt",
  description: "Youtube Interface",
  async execute(message) {
    const { channel } = message.member.voice;
    if (!channel) return message.channel.send("Must Be in VC to use this command");
    const invite = await channel.createInvite({ maxAge: 86400, targetApplication: YOUTUBE_TOGETHER, targetType: InviteTargetType.EmbeddedApplication });
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Welcome to YouTube!")
          .setColor("Red")
          .setDescription(`To watch youtube together [Click me](${invite.url})`)
          .setTimestamp(),
      ],
      components: [
        new ActionRowBuilder().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("Open YouTube!").setURL(invite.url)),
      ],
    });
  },
};
