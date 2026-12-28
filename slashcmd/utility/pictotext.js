const path = require("node:path");
const { ApplicationCommandOptionType } = require("discord.js");
const { createWorker } = require("tesseract.js");
const { getPublicFile } = require("../../classes/http");
const { truncate } = require("../../classes/util");

// The language file comes from an npm package, so nothing has to be downloaded.
const langPath = path.join(path.dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");

module.exports = {
  name: "pictotext",
  description: "Converts image to text",
  options: [{ name: "image", description: "The image to convert to text", type: ApplicationCommandOptionType.Attachment, required: true }],
  run: async (client, interaction) => {
    const file = interaction.options.getAttachment("image");
    if (!/^image\/(png|jpe?g|webp|bmp|gif)/.test(file.contentType ?? "")) return interaction.followUp("Please provide an image");
    const image = await getPublicFile(file.url);
    const worker = await createWorker("eng", undefined, { langPath, cacheMethod: "none", errorHandler: (error) => console.error("pictotext:", error) });
    try {
      const { data } = await worker.recognize(image);
      return await interaction.followUp({ content: truncate(data.text.trim(), 2000) || "There is no text in that image", allowedMentions: { parse: [] } });
    } finally {
      await worker.terminate();
    }
  },
};
