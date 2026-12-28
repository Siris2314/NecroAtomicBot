const { EmbedBuilder } = require("discord.js");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "pp",
  description: "PP Size(Dank Memer Style)",
  usage: "[@user]",
  async execute(message, args) {
    const { user } = (await findMember(message, args[0])) ?? message.member;
    const size = (Number(user.id.slice(-3)) % 20) + 1;
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor("#242424")
          .setTitle("PP size machine")
          .setDescription(`${(size / 2.54).toFixed(2)} inch\n ${user.username}'s PP \n8${"=".repeat(size)}D`),
      ],
    });
  },
};
