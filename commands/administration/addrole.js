const { roleProblem } = require("../../classes/target");

module.exports = {
  name: "addrole",
  description: "adds roles to users",
  usage: "@user @role",
  permission: "ManageRoles",
  async execute(message, args, client) {
    const target = message.mentions.members.first();
    if (!target) return message.channel.send("Please specify user");
    const role = message.mentions.roles.first();
    const error = roleProblem(message.member, role);
    if (error) return message.channel.send(error);
    await target.roles.add(role);
    await message.channel.send(`${target.user.username} has been given a new role`);
  },
};
