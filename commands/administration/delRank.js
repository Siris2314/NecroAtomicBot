const RankSchema = require("../../schemas/ranks");

module.exports = {
  name: "deleterank",
  description: "Deletes Role from Rank System",
  permission: "Administrator",
  async execute(message, args, client) {
    const name = args.join(" ");
    if (!name) return message.channel.send("Please specify a rank");
    const { deletedCount } = await RankSchema.deleteOne({ Guild: message.guild.id, Rank: name });
    await message.channel.send(deletedCount ? "Rank has been deleted" : "There isn't any data found for this rank");
  },
};
