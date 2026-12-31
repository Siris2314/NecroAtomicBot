const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");

const SOURCES = [
  async () => {
    // Written out, because "safe-mode=" with an equals sign does not switch it on.
    const { setup, delivery } = await getJSON("https://v2.jokeapi.dev/joke/Any?type=twopart&safe-mode", { timeout: 8_000 });
    return { setup, punchline: delivery };
  },
  () => getJSON("https://official-joke-api.appspot.com/random_joke", { timeout: 8_000 }),
];

/** A joke from the first site that answers. */
async function findJoke() {
  for (const source of SOURCES) {
    try {
      const joke = await source();
      if (joke.setup && joke.punchline) return joke;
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
          .addFields({ name: `:rofl: ${joke.setup} :rofl:`.slice(0, 256), value: joke.punchline.slice(0, 1024) })
          .setTimestamp(),
      ],
    });
  },
};
