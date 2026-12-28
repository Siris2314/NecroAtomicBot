const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { note, problem } = require("./embeds");

/** Answers a (deferred) command. A second answer replaces the first, so every command leaves one message. */
const answer = (interaction, content) =>
  interaction.editReply({ embeds: [typeof content === "string" ? note(content) : content], components: [] });

const refuse = (interaction, text) => answer(interaction, problem(text));

/**
 * Returns the queue the member may control, or answers the interaction and returns null.
 */
async function requireQueue(client, interaction) {
  const channel = interaction.member.voice.channel;
  if (!channel) {
    await refuse(interaction, "Join a voice channel first.");
    return null;
  }
  const queue = client.player.getQueue(interaction.guildId);
  if (!queue?.nowPlaying) {
    await refuse(interaction, "Nothing is playing right now. Start a song with `/play`.");
    return null;
  }
  if (queue.channelId !== channel.id) {
    await refuse(interaction, `I am playing in <#${queue.channelId}>. Join that channel to control the music.`);
    return null;
  }
  return queue;
}

/** Answers and returns false when the member cannot add songs. */
async function requireVoice(client, interaction) {
  const channel = interaction.member.voice.channel;
  if (!channel) {
    await refuse(interaction, "Join a voice channel first.");
    return false;
  }
  const queue = client.player.getQueue(interaction.guildId);
  if (queue?.nowPlaying && queue.channelId && queue.channelId !== channel.id) {
    await refuse(interaction, `I am already playing in <#${queue.channelId}>.`);
    return false;
  }
  return true;
}

const controls = (queue) =>
  new ActionRowBuilder().addComponents(
    queue.paused
      ? new ButtonBuilder().setCustomId("music:resume").setEmoji("▶️").setStyle(ButtonStyle.Success)
      : new ButtonBuilder().setCustomId("music:pause").setEmoji("⏸️").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("music:skip").setEmoji("⏭️").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("music:loop").setEmoji(queue.repeatMode === 1 ? "🔂" : "🔁").setStyle(queue.repeatMode ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("music:queue").setEmoji("📜").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("music:stop").setEmoji("⏹️").setStyle(ButtonStyle.Danger)
  );

/** Answers with the message of expected errors and logs the others. */
async function reportError(interaction, error) {
  if (error.constructor.name !== "UserError") console.error("[music]", error);
  const text = error.constructor.name === "UserError" ? error.message : `I could not load that: ${error.message}`;
  await refuse(interaction, text.slice(0, 1900)).catch(() => {});
}

module.exports = { answer, refuse, requireQueue, requireVoice, controls, reportError };
