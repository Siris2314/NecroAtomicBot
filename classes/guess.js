// "What is in this picture?" games for one player.
const { EmbedBuilder } = require("discord.js");

const MAX_ATTEMPTS = 10;
const running = new Set();
const normalise = (text) => text.normalize("NFD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * @param {import("discord.js").Message} message
 * @param {{ title: string, answers: string[], image?: Buffer, imageUrl?: string }} question the first answer is the one that is shown
 */
async function guessGame(message, { title, answers, image, imageUrl }) {
  const key = `${message.channel.id}:${message.author.id}`;
  if (running.has(key)) return message.reply("Finish your current game first, or type `stop`.");
  running.add(key);
  const accepted = answers.map(normalise);

  try {
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(title)
          .setDescription(`You have ${MAX_ATTEMPTS} attempts. Type \`stop\` to give up.`)
          .setImage(image ? "attachment://question.png" : imageUrl ?? null)
          .setColor("Random")
          .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() }),
      ],
      files: image ? [{ attachment: image, name: "question.png" }] : [],
    });
  } catch (error) {
    running.delete(key);
    throw error;
  }

  const collector = message.channel.createMessageCollector({
    filter: (reply) => reply.author.id === message.author.id,
    idle: 60_000,
    max: MAX_ATTEMPTS,
  });
  collector.on("collect", (reply) => {
    if (accepted.includes(normalise(reply.content))) collector.stop("won");
    else if (reply.content.toLowerCase() === "stop") collector.stop("stopped");
    else if (collector.collected.size < MAX_ATTEMPTS) {
      reply.reply(`Wrong Guess! ${MAX_ATTEMPTS - collector.collected.size} attempts left.`).catch(() => {});
    }
  });
  collector.on("end", (_, reason) => {
    running.delete(key);
    message.channel.send(reason === "won" ? `You Win! It is **${answers[0]}**.` : `You Lose! It was **${answers[0]}**.`).catch(() => {});
  });
  return undefined;
}

module.exports = { guessGame };
