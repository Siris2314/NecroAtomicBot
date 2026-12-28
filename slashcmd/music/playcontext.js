const { ApplicationCommandType } = require("discord.js");
const { requireVoice, reportError } = require("../../classes/music/helpers");
const resolver = require("../../classes/music/resolver");

module.exports = {
  name: "playcontext",
  type: ApplicationCommandType.Message,
  run: async (client, interaction) => {
    if (!(await requireVoice(client, interaction))) return;
    const text = interaction.targetMessage.content.trim();
    if (!text) return interaction.followUp("That message has no text to play.");
    try {
      const link = text.match(/https?:\/\/[^\s<>]+/)?.[0];
      const result =
        (await resolver.resolve(link ?? text, interaction.user.username)) ??
        { songs: await resolver.search(text.slice(0, 200), 1, interaction.user.username) };
      if (!result.songs.length) return interaction.followUp("I found no songs for that message.");
      await interaction.followUp("Queueing your songs......");
      await client.player.enqueue(interaction, result);
    } catch (error) {
      await reportError(interaction, error);
    }
  },
};
