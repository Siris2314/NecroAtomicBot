const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");

const row = (index, total, disabled = false) =>
  new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("page:first").setEmoji("⏪").setStyle(ButtonStyle.Secondary).setDisabled(disabled || index === 0),
    new ButtonBuilder().setCustomId("page:previous").setEmoji("◀️").setStyle(ButtonStyle.Primary).setDisabled(disabled || index === 0),
    new ButtonBuilder().setCustomId("page:count").setLabel(`${index + 1} / ${total}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
    new ButtonBuilder().setCustomId("page:next").setEmoji("▶️").setStyle(ButtonStyle.Primary).setDisabled(disabled || index === total - 1),
    new ButtonBuilder().setCustomId("page:last").setEmoji("⏩").setStyle(ButtonStyle.Secondary).setDisabled(disabled || index === total - 1)
  );

/**
 * Sends a list of embeds as one message with page buttons.
 * @param {any} target the message or (deferred) interaction to answer
 * @param {import("discord.js").EmbedBuilder[]} pages
 * @param {object} [options] `extra` returns more rows of buttons to show below the page buttons
 */
async function paginate(target, pages, { time = 120_000, start = 0, extra = () => [] } = {}) {
  const isInteraction = typeof target.followUp === "function";
  const send = (payload) => (isInteraction ? target.followUp(payload) : target.channel.send(payload));
  if (pages.length <= 1) return send({ embeds: pages, components: extra() });

  let index = Math.min(start, pages.length - 1);
  const message = await send({ embeds: [pages[index]], components: [row(index, pages.length), ...extra()] });
  const userId = (target.user ?? target.author).id;

  const collector = message.createMessageComponentCollector({
    filter: (i) => i.customId.startsWith("page:"),
    idle: time,
  });
  collector.on("collect", async (i) => {
    try {
      if (i.user.id !== userId) {
        await i.reply({ content: "Only the person who ran the command can turn the pages.", flags: MessageFlags.Ephemeral });
        return;
      }
      if (i.customId === "page:first") index = 0;
      if (i.customId === "page:previous") index = Math.max(0, index - 1);
      if (i.customId === "page:next") index = Math.min(pages.length - 1, index + 1);
      if (i.customId === "page:last") index = pages.length - 1;
      await i.update({ embeds: [pages[index]], components: [row(index, pages.length), ...extra()] });
    } catch (error) {
      console.error("Page button failed:", error.message);
    }
  });
  collector.on("end", () => {
    message.edit({ components: [row(index, pages.length, true), ...extra()] }).catch(() => {});
  });
  return message;
}

module.exports = paginate;
