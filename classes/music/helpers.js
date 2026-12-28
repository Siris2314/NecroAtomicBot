const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

/**
 * Returns the queue the member may control, or answers the interaction and returns null.
 */
async function requireQueue(client, interaction) {
  const channel = interaction.member.voice.channel;
  if (!channel) {
    await interaction.followUp("Must be in VC to use command");
    return null;
  }
  const queue = client.player.getQueue(interaction.guildId);
  if (!queue?.nowPlaying) {
    await interaction.followUp(`No Songs Playing in ${channel}`);
    return null;
  }
  if (queue.channelId !== channel.id) {
    await interaction.followUp(`I am playing in <#${queue.channelId}>. Join that channel to control the music.`);
    return null;
  }
  return queue;
}

/** Answers and returns false when the member cannot add songs. */
async function requireVoice(client, interaction) {
  const channel = interaction.member.voice.channel;
  if (!channel) {
    await interaction.followUp("Must be in VC to play command");
    return false;
  }
  const queue = client.player.getQueue(interaction.guildId);
  if (queue?.nowPlaying && queue.channelId && queue.channelId !== channel.id) {
    await interaction.followUp(`I am already playing in <#${queue.channelId}>.`);
    return false;
  }
  return true;
}

const controls = () =>
  new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("music:pause").setEmoji("⏸️").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("music:resume").setEmoji("▶️").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("music:skip").setEmoji("⏭️").setStyle(ButtonStyle.Primary)
  );

function progressBar(played, total, size = 18) {
  const position = total ? Math.min(size - 1, Math.round((played / total) * size)) : 0;
  return `${"▬".repeat(position)}🔘${"▬".repeat(size - 1 - position)}`;
}

/** Answers with the message of expected errors and logs the others. */
async function reportError(interaction, error) {
  if (error.constructor.name !== "UserError") console.error("[music]", error);
  const text = error.constructor.name === "UserError" ? error.message : `I could not load that: ${error.message}`;
  await interaction.followUp({ content: text.slice(0, 1900), allowedMentions: { parse: [] } }).catch(() => {});
}

module.exports = { requireQueue, requireVoice, controls, progressBar, reportError };
