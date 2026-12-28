const { ApplicationCommandOptionType } = require("discord.js");
const { openRecording, play, voiceProblem } = require("../../classes/clips");

module.exports = {
  name: "playrecord",
  description: "Plays Recording in VC",
  options: [{ name: "name", description: "Name of recording", type: ApplicationCommandOptionType.String, max_length: 50, required: true }],
  run: async (client, interaction) => {
    const problem = voiceProblem(client, interaction.member);
    if (problem) return interaction.followUp(problem);
    const recording = await openRecording(interaction.guildId, interaction.options.getString("name"));
    if (!recording) return interaction.followUp("⚠️ There is no recording with that name yet, please run /record first.");
    await interaction.followUp("Playing the recording...");
    await play(client, interaction.member, recording);
    return undefined;
  },
};
