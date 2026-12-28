module.exports = {
  name: "pull",
  description: "pulls members into VC",
  usage: "@user",
  permission: "MoveMembers",
  async execute(message, args, client) {
    const member = message.mentions.members.first();
    if (!member) return message.channel.send("Please mention a member to pull");
    if (!member.voice.channel) return message.channel.send("This member is not in a VC");
    const { channel } = message.member.voice;
    if (!channel) return message.channel.send("Must be in a VC to use this command");
    await member.voice.setChannel(channel);
    await message.channel.send(`Moved member to ${channel}`);
  },
};
