const RankSchema = require("../../schemas/ranks");
const { roleProblem } = require("../../classes/target");

module.exports = {
  name: "addrank",
  description: "Adds Role Rank System",
  usage: "<prefix> addrank @role <name>",
  permission: "Administrator",
  async execute(message, args, client) {
    const role = message.mentions.roles.first();
    const name = args.slice(1).join(" ");
    const error = roleProblem(message.member, role);
    if (error) return message.channel.send(error);
    if (!name) return message.channel.send("Please specify a name for the rank after the role");
    const key = { Guild: message.guild.id, Rank: name };
    if (await RankSchema.exists(key)) return message.channel.send("Rank Already Exists");
    await RankSchema.create({ ...key, Role: role.id });
    await message.channel.send({ content: `${role} is new rank -> ${name}`, allowedMentions: { parse: [] } });
  },
};
