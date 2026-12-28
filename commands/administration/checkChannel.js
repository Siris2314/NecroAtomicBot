const Schema = require("../../schemas/welcomeChannel");

module.exports = {
  name: "check-channel",
  description: "checks for welcome channel",
  permission: "Administrator",
  async execute(message, args, client) {
    const data = await Schema.findOne({ Guild: message.guild.id }).lean();
    await message.channel.send(data ? `Welcome Channel => <#${data.Channel}>` : "This guild has no data stored");
  },
};
