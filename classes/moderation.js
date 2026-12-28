const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");

/**
 * Why `actor` must not kick, ban, mute... `target`, or null when it is allowed.
 * @param {import("discord.js").GuildMember} actor
 * @param {import("discord.js").GuildMember | null} target
 * @param {string} verb
 */
function problem(actor, target, verb) {
  if (!target) return "Member is not found.";
  const { guild } = actor;
  const me = guild.members.me;
  if (target.id === actor.id) return `You cannot ${verb} yourself`;
  if (target.id === me.id) return `I cannot ${verb} myself`;
  if (target.id === guild.ownerId) return `I cannot ${verb} the owner of the server`;
  if (actor.id !== guild.ownerId && actor.roles.highest.comparePositionTo(target.roles.highest) <= 0) {
    return `You cannot ${verb} people who are at the same role level or higher role level than you`;
  }
  if (me.roles.highest.comparePositionTo(target.roles.highest) <= 0) {
    return `I cannot ${verb} this user as their highest role is the same as or higher than mine`;
  }
  return null;
}

/** Sends a direct message; members with closed DMs are skipped. */
const notify = (user, content) => user.send(content).then(() => true, () => false);

/**
 * Asks yes or no with two buttons. `target` is the message or the (deferred) interaction of the command.
 * @returns {Promise<{ confirmed: boolean, finish: (text: string, color?: any) => Promise<any> }>}
 *   `finish` replaces the question with a result
 */
async function confirm(target, question, { time = 20_000 } = {}) {
  const embed = (text, color) => new EmbedBuilder().setDescription(text).setColor(color);
  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("confirm:yes").setLabel("Yes").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("confirm:no").setLabel("No").setStyle(ButtonStyle.Danger)
  );
  const payload = { embeds: [embed(question, "Blue")], components: [buttons] };
  const message = await (typeof target.followUp === "function" ? target.followUp(payload) : target.channel.send(payload));
  const userId = (target.user ?? target.author).id;
  const finish = (text, color = "Green") => message.edit({ embeds: [embed(text, color)], components: [] });

  const answer = await message
    .awaitMessageComponent({ filter: (i) => i.user.id === userId, time })
    .catch(() => null);
  if (!answer) {
    await finish("You took too much time! timed out", "Red");
    return { confirmed: false, finish };
  }
  await answer.deferUpdate();
  const confirmed = answer.customId === "confirm:yes";
  if (!confirmed) await finish(":x: | Action was canceled!", "Red");
  return { confirmed, finish };
}

module.exports = { problem, notify, confirm };
