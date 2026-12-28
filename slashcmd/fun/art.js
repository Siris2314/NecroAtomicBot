const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const ai = require("../../classes/ai");
const { truncate } = require("../../classes/util");

const STYLES = [
  "Anime", "Realistic", "Oil Painting", "Watercolor", "Pixel Art", "Fantasy", "Cyberpunk", "Steampunk", "Comic",
  "Ghibli Inspired", "Low Poly", "Line Art", "Surreal", "Synthwave", "Ink Drawing", "Pastel",
];

module.exports = {
  name: "art",
  description: "AI Generated Art",
  options: [
    { name: "query", description: "Image Query", type: ApplicationCommandOptionType.String, max_length: 800, required: true },
    {
      name: "style", description: "Style of Art", type: ApplicationCommandOptionType.String, required: false,
      choices: STYLES.map((name) => ({ name, value: name })),
    },
  ],
  run: async (client, interaction) => {
    if (!ai.enabled()) return interaction.followUp(ai.MISSING_KEY);
    const query = interaction.options.getString("query");
    const style = interaction.options.getString("style") ?? "Realistic";
    let image;
    try {
      image = await ai.draw(`${query}, ${style.toLowerCase()} style`);
    } catch (error) {
      console.error("art:", error.message);
      return interaction.followUp("The picture could not be made. The Hugging Face account may be out of credits.");
    }
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor("Random")
          .setTitle(truncate(`${query} Art with style ${style}`, 256))
          .setImage("attachment://art.png")
          .setTimestamp(),
      ],
      files: [{ attachment: image, name: "art.png" }],
    });
  },
};
