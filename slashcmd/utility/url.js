const { ApplicationCommandOptionType } = require("discord.js");
const { getJSON } = require("../../classes/http");

module.exports = {
  name: "url",
  description: "Shortens URL",
  options: [
    { name: "url", description: "URL to Shorten", type: ApplicationCommandOptionType.String, required: true },
    {
      name: "extension", description: "Extension for your url: for example is.gd/your_extension (letters, numbers and _)",
      type: ApplicationCommandOptionType.String, min_length: 5, max_length: 30, required: false,
    },
  ],
  run: async (client, interaction) => {
    const result = await getJSON("https://is.gd/create.php", {
      query: { format: "json", url: interaction.options.getString("url"), shorturl: interaction.options.getString("extension") },
    });
    await interaction.followUp(result.shorturl ? `Shortened URL: ${result.shorturl}` : `An error occurred: ${result.errormessage}`);
  },
};
