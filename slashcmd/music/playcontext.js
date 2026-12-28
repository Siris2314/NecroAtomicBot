const { ApplicationCommandType } = require("discord.js");
const { answer, refuse, requireVoice, reportError } = require("../../classes/music/helpers");
const { isAudioFile } = require("../../classes/music/direct");
const resolver = require("../../classes/music/resolver");

module.exports = {
  name: "playcontext",
  type: ApplicationCommandType.Message,
  run: async (client, interaction) => {
    if (!(await requireVoice(client, interaction))) return;
    const text = interaction.targetMessage.content.trim();
    const files = interaction.targetMessage.attachments.filter((file) => isAudioFile(file.name));
    if (!text && !files.size) return refuse(interaction, "That message has no text or audio file to play.");
    try {
      await answer(interaction, "🔎 Looking for the song...");
      const link = text.match(/https?:\/\/[^\s<>]+/)?.[0];
      const result = files.size
        ? { songs: files.map((file) => resolver.fromFile(file.url, interaction.user.username, file.name).songs[0]) }
        : (await resolver.resolve(link ?? text, interaction.user.username)) ??
          { songs: await resolver.search(text.slice(0, 200), 1, interaction.user.username) };
      if (!result.songs.length) return refuse(interaction, "I found no songs for that message.");
      await client.player.enqueue(interaction, result);
    } catch (error) {
      await reportError(interaction, error);
    }
  },
};
