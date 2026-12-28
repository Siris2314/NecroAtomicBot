const countries = require("./country.json");
const { guessGame } = require("../../classes/guess");
const { random } = require("../../classes/util");

module.exports = {
  name: "flagguess",
  description: "Starts a flag guessing game",
  async execute(message) {
    const [name, code] = random(Object.entries(countries));
    await guessGame(message, {
      title: "Which country has this flag?",
      answers: [name.trim(), code],
      imageUrl: `https://flagcdn.com/w640/${code.toLowerCase()}.png`,
    });
  },
};
