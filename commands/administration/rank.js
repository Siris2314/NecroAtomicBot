const RankSchema = require("../../schemas/ranks");

module.exports = {
  name: "rank",
  description: "Singular Rank Display",
  async execute(message, args, client) {
    const name = args.join(" ");
    if (!name) return message.channel.send("Please specify a rank");
    const data = await RankSchema.findOne({ Guild: message.guild.id, Rank: name }).lean();
    if (!data) return message.channel.send("Rank does not exist");
    await message.member.roles.add(data.Role);
    await message.channel.send({ content: `You have received <@&${data.Role}>`, allowedMentions: { parse: [] } });
  },
};
