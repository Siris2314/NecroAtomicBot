const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { screenshot } = require("../../classes/lookup");

module.exports = {
  name: "screenshot",
  description: "Take a screenshot of a website",
  options: [{ name: "url", description: "The url of the website to take a screenshot of", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const text = interaction.options.getString("url").trim();
    const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    if (!URL.canParse(url) || !new URL(url).hostname.includes(".")) return interaction.followUp("Please provide the link of a website");
    // The picture can show anything, so it is only allowed where adult content is.
    if (!interaction.channel.nsfw && !interaction.memberPermissions.has("ManageMessages")) {
      return interaction.followUp("Only moderators can take screenshots outside of age-restricted channels");
    }
    let image;
    try {
      image = await screenshot(url);
    } catch (error) {
      console.error("screenshot:", error.message);
      return interaction.followUp("I could not take a screenshot of that website");
    }
    return interaction.followUp({
      embeds: [new EmbedBuilder().setTitle("Screenshotted!").setURL(url).setImage("attachment://screenshot.png")],
      files: [{ attachment: image, name: "screenshot.png" }],
    });
  },
};
