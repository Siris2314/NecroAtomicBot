const { ApplicationCommandOptionType } = require("discord.js");
const { traceEmbed } = require("../../classes/anime");

module.exports = {
  name: "anitrace",
  description: "Trace a anime by using a image",
  options: [{ name: "image", description: "Image URL of the anime", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const image = interaction.options.getString("image");
    if (!/^https?:\/\/\S+$/.test(image)) return interaction.followUp("Please provide the link of an image");
    let embed;
    try {
      embed = await traceEmbed(image, { adult: interaction.channel.nsfw });
    } catch (error) {
      console.error("anitrace:", error.message);
      return interaction.followUp("Unable to Fetch the image");
    }
    return interaction.followUp(embed ? { embeds: [embed] } : "No result found");
  },
};
