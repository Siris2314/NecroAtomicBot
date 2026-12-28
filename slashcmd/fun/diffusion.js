const { ApplicationCommandOptionType } = require("discord.js");
const ai = require("../../classes/ai");

const AVOID = [
  "worst quality", "normal quality", "low quality", "low res", "text", "watermark", "logo", "banner", "extra digits", "cropped", "jpeg artifacts",
  "signature", "username", "error", "sketch", "duplicate", "ugly", "monochrome", "horror", "geometry", "mutation", "disgusting", "bad anatomy",
];

module.exports = {
  name: "diffusion",
  description: "Diffusion Based Art",
  options: [
    { name: "query", description: "Image Query", type: ApplicationCommandOptionType.String, max_length: 800, required: true },
    {
      name: "style", description: "Negative Prompt for Model", type: ApplicationCommandOptionType.String, required: false,
      choices: AVOID.map((name) => ({ name, value: name })),
    },
  ],
  run: async (client, interaction) => {
    if (!ai.enabled()) return interaction.followUp(ai.MISSING_KEY);
    try {
      const image = await ai.draw(interaction.options.getString("query"), { avoid: interaction.options.getString("style") ?? "blurry" });
      return await interaction.followUp({ files: [{ attachment: image, name: "diffusion.png" }] });
    } catch (error) {
      console.error("diffusion:", error.message);
      return interaction.followUp("The picture could not be made. The Hugging Face account may be out of credits.");
    }
  },
};
