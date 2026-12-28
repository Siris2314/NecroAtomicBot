const { EmbedBuilder } = require("discord.js");
const Starboard = require("../schemas/starboard");
const { truncate } = require("./util");

const running = new Map(); // one update per message at a time, so that no post is made twice

async function sync(client, reaction) {
  if (reaction.partial) await reaction.fetch();
  const message = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
  const data = await Starboard.findOne({ Guild: message.guild.id }).lean();
  const board = message.guild.channels.cache.get(data?.Channel);
  if (!board || message.channel.id === board.id) return;

  const recent = await board.messages.fetch({ limit: 100 });
  const existing = recent.find((post) => post.author.id === client.user.id && post.embeds[0]?.footer?.text.startsWith(message.id));
  const stars = reaction.count ?? 0;
  const content = `${stars} - ⭐ | ${message.channel}`;
  if (existing) {
    if (stars) await existing.edit(content);
    else await existing.delete();
    return;
  }
  if (!stars) return;
  const embed = new EmbedBuilder()
    .setColor("Gold")
    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
    .setDescription(truncate(`**[Jump to this message](${message.url})**\n\n${message.content}`, 4096))
    .setFooter({ text: `${message.id} - ${message.createdAt.toUTCString()}` });
  const picture = message.attachments.find((file) => file.contentType?.startsWith("image/"));
  if (picture) embed.setImage(picture.url);
  await board.send({ content, embeds: [embed] });
}

function updateStarboard(client, reaction) {
  if (reaction.emoji.name !== "⭐" || !reaction.message.guildId) return undefined;
  const { id } = reaction.message;
  const task = (running.get(id) ?? Promise.resolve()).catch(() => {}).then(() => sync(client, reaction));
  running.set(id, task);
  return task.finally(() => running.get(id) === task && running.delete(id));
}

module.exports = { updateStarboard };
