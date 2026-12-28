const { ApplicationCommandOptionType } = require("discord.js");
const { petpet } = require("../../classes/memes");

module.exports = {
  name: "petpet",
  description: "Pet a picture",
  options: [{ name: "target", description: "Select whose profile pic you want to see", type: ApplicationCommandOptionType.User, required: true }],
  run: async (client, interaction) => {
    const image = await petpet(interaction.options.getUser("target"));
    await interaction.followUp({ files: [{ attachment: image, name: "petpet.gif" }] });
  },
};
