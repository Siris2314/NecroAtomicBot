const { ApplicationCommandOptionType } = require("discord.js");
const { play, speech, voiceProblem } = require("../../classes/clips");

module.exports = {
  name: "tts",
  description: "Text-to-Speech Command",
  options: [
    { name: "text", description: "Text to convert to speech(under 1024 characters)", type: ApplicationCommandOptionType.String, max_length: 1024, required: true },
  ],
  run: async (client, interaction) => {
    const problem = voiceProblem(client, interaction.member);
    if (problem) return interaction.followUp(problem);
    let audio;
    try {
      audio = await speech(interaction.options.getString("text"));
    } catch (error) {
      console.error("tts:", error.message);
      return interaction.followUp("Request has failed");
    }
    await interaction.followUp("Playing Audio.........");
    await play(client, interaction.member, audio);
    return undefined;
  },
};
