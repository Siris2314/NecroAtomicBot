const { EmbedBuilder } = require("discord.js");
const { getJSON, HttpError } = require("../../classes/http");

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (names) => names.map((name) => `➥ ${capitalize(name)}`).join("\n") || "➥ None";

module.exports = {
  name: "pokemon",
  description: "Returns information on the pokemon",
  usage: "<name or number>",
  async execute(message, args) {
    const query = args.join("-").toLowerCase();
    if (!query) return message.reply("You need to type a pokemon!");
    let pokemon;
    try {
      pokemon = await getJSON(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(query)}`);
    } catch (error) {
      if (error instanceof HttpError && error.status < 500) return message.channel.send("I didn't find that pokemon!");
      throw error;
    }
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(capitalize(pokemon.name))
          .setThumbnail(pokemon.sprites.front_default)
          .setColor("Blue")
          .addFields(
            { name: "Height", value: `${pokemon.height * 10} (cm)`, inline: true },
            { name: "Weight", value: `${pokemon.weight / 10} (kg)`, inline: true },
            { name: "Type", value: pokemon.types.map(({ type }) => capitalize(type.name)).join(", "), inline: true },
            { name: `Abilities[${pokemon.abilities.length}]`, value: list(pokemon.abilities.map(({ ability }) => ability.name)), inline: true },
            { name: "Stats", value: list(pokemon.stats.map((entry) => `${entry.stat.name} [${entry.base_stat}]`)), inline: true },
            { name: `Moves[${pokemon.moves.length}]`, value: list(pokemon.moves.slice(0, 3).map(({ move }) => move.name)), inline: true }
          )
          .setTimestamp(),
      ],
    });
  },
};
