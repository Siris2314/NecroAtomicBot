const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");

module.exports = {
  name: "jokes",
  description: "Get jokes",
  async execute(message) {
    const joke = await getJSON("https://official-joke-api.appspot.com/random_joke");
    await message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Jokes")
          .setColor(3973927)
          .addFields({ name: `:rofl: ${joke.setup} :rofl:`.slice(0, 256), value: joke.punchline })
          .setTimestamp(),
      ],
    });
  },
};
