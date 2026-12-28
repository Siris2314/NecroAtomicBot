const Schema = require("../../schemas/count");

module.exports = {
  name: "resetcount",
  description: "Resets the counting.",
  permission: "Administrator",
  async execute(message, args, client) {
    const { matchedCount } = await Schema.updateOne({ Guild: message.guild.id }, { $set: { Count: 0, UserID: null } });
    await message.channel.send(matchedCount ? "Counting System Resetted." : "Set a Counting Channel First");
  },
};
