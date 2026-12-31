const { EmbedBuilder } = require("discord.js");
const { BOT_HEADERS, getJSON } = require("../../classes/http");

// The site has harmless dad jokes, apart from a few that are about groups of people.
const SKIP = /mexican|midget|dwarf|\bfat\b|half blind/i;

const SOURCES = [
  async () => {
    const { joke } = await getJSON("https://icanhazdadjoke.com/", { headers: { ...BOT_HEADERS, Accept: "application/json" }, timeout: 8_000 });
    const [, setup, punchline] = joke.match(/^([^?]+\?)\s+(.+)$/s) ?? [];
    return setup ? { setup, punchline } : { setup: joke };
  },
  async () => {
    // Its other categories have offensive jokes, even in safe mode.
    const { setup, delivery } = await getJSON("https://v2.jokeapi.dev/joke/Programming?type=twopart&safe-mode", { timeout: 8_000 });
    return { setup, punchline: delivery };
  },
];

/** A joke from the first site that answers. */
async function findJoke() {
  for (const source of SOURCES) {
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const joke = await source();
        if (joke.setup && !SKIP.test(`${joke.setup} ${joke.punchline ?? ""}`)) return joke;
      }
    } catch (error) {
      console.error("jokes:", error.message);
    }
  }
  return null;
}

module.exports = {
  name: "jokes",
  description: "Get jokes",
  async execute(message) {
    const joke = await findJoke();
    if (!joke) return message.channel.send("I am out of jokes right now. Please try again later.");
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Jokes")
          .setColor(3973927)
          .setDescription(joke.punchline ? `:rofl: **${joke.setup}**\n\n${joke.punchline}` : `:rofl: ${joke.setup}`)
          .setTimestamp(),
      ],
    });
  },
};
