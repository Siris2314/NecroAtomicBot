const Schema = require("../../schemas/anti-invite");

module.exports = {
  name: "invite-off",
  description: "Turns off anti-invite system",
  permission: "Administrator",
  async execute(message, args, client) {
    const { deletedCount } = await Schema.deleteMany({ Server: message.guild.id });
    await message.channel.send(deletedCount ? `Anti-Invite has been turned off in ${message.guild.name}` : "Server never had anti-invite on");
  },
};
