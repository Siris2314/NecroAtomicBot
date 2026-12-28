const { ApplicationCommandOptionType } = require("discord.js");
const { record, voiceProblem } = require("../../classes/clips");

module.exports = {
  name: "record",
  description: "Records stuff in VC",
  options: [{ name: "name", description: "Name of the recording", type: ApplicationCommandOptionType.String, max_length: 50, required: true }],
  run: async (client, interaction) => {
    const problem = voiceProblem(client, interaction.member);
    if (problem) return interaction.followUp(problem);
    await interaction.followUp("🎙️ Recording you now. I stop when you are silent for two seconds, or after five minutes.");
    try {
      await record(client, interaction.member, interaction.options.getString("name"));
    } catch (error) {
      console.error("record:", error.message);
      return interaction.followUp("I could not hear anything. Make sure you have a working Mic!");
    }
    return interaction.followUp("✅ Finished recording. Use /playrecord with the same name to hear it.");
  },
};
