const { memberEmbed } = require("../../classes/info");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "whois",
  description: "Displays info for a user",
  usage: "[@user]",
  async execute(message, args) {
    const member = (await findMember(message, args[0])) ?? message.member;
    await message.channel.send({ embeds: [await memberEmbed(member)] });
  },
};
