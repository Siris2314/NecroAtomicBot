const paginate = require("../../classes/paginator");
const { findUser } = require("../../classes/target");
const { warningPages } = require("../../classes/warnings");

module.exports = {
  name: "warns",
  description: "Checks users warnings",
  usage: "@user",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const user = await findUser(message, args[0]);
    if (!user) return message.channel.send("Member not found");
    await paginate(message, await warningPages(message.guild, user));
  },
};
