const { guessGame } = require("../../classes/guess");
const { getJSON } = require("../../classes/http");

module.exports = {
  name: "pokemonguess",
  description: "Starts a pokemon guessing game",
  async execute(message) {
    const id = 1 + Math.floor(Math.random() * 1025);
    const pokemon = await getJSON(`https://pokeapi.co/api/v2/pokemon/${id}`);
    const { name } = pokemon.species;
    await guessGame(message, {
      title: "Who's that Pokémon?",
      answers: [name[0].toUpperCase() + name.slice(1)],
      imageUrl: pokemon.sprites.other["official-artwork"].front_default ?? pokemon.sprites.front_default,
    });
  },
};
