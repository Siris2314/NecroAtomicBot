const Schema = require("../../schemas/count");

module.exports = {
  name: "removecount",
  description: "Disables Counting System",
  permission: "Administrator",
  async execute(message, args, client) {
    const { deletedCount } = await Schema.deleteMany({ Guild: message.guild.id });
    await message.channel.send(deletedCount ? "Counting system Disabled." : "Set a Counting Channel First");
  },
};
