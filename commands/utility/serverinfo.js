const { serverEmbed } = require("../../classes/info");

module.exports = {
  name: "serverinfo",
  description: "Info On Server",
  async execute(message) {
    await message.channel.send({ embeds: [await serverEmbed(message.guild)] });
  },
};
