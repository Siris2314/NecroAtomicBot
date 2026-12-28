module.exports = {
  name: "voicekick",
  description: "Kicks a member out of a voice channel",
  usage: "@user",
  permission: "MoveMembers",
  async execute(message, args, client) {
    const reply = async (text) => {
      const answer = await message.channel.send(text);
      setTimeout(() => answer.delete().catch(() => {}), 10_000);
    };
    const member = message.mentions.members.first();
    if (!member) return reply("Please mention user to kick from VC");
    const { channel } = member.voice;
    if (!channel) return reply("User Is Not In Any Voice Channel!");
    await member.voice.disconnect();
    return reply(`${member.user.username} has been kicked from ${channel}`);
  },
};
