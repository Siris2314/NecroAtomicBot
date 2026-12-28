const { ApplicationCommandOptionType } = require("discord.js");
const { play, voiceProblem } = require("../../classes/clips");
const { isSpotify, spotifyPreview } = require("../../classes/lookup");

module.exports = {
  name: "spotify",
  description: "Returns spotify info on a track and plays a preview in a voice channel",
  options: [{ name: "url", description: "The url of the track to bring info on", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const url = interaction.options.getString("url").trim();
    if (!isSpotify(url)) return interaction.followUp("Invalid Spotify Track URL");
    let preview;
    try {
      preview = await spotifyPreview(url);
    } catch (error) {
      console.error("spotify:", error.message);
      return interaction.followUp("Invalid Spotify Track URL");
    }
    const problem = preview.audio ? voiceProblem(client, interaction.member) : "Spotify has no preview for this track.";
    await interaction.followUp({ content: problem ? `Not playing the preview: ${problem}` : undefined, embeds: [preview.embed] });
    if (!problem) await play(client, interaction.member, preview.audio);
    return undefined;
  },
};
