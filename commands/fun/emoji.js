const { truncate } = require("../../classes/util");

const SPECIAL = {
  0: ":zero:", 1: ":one:", 2: ":two:", 3: ":three:", 4: ":four:", 5: ":five:", 6: ":six:", 7: ":seven:", 8: ":eight:", 9: ":nine:",
  "#": ":hash:", "*": ":asterisk:", "?": ":grey_question:", "!": ":grey_exclamation:", " ": "   ",
};

module.exports = {
  name: "emoji",
  description: "turns words into emoji",
  usage: "<text>",
  async execute(message, args) {
    if (!args.length) return message.channel.send("Please enter something to change");
    const text = [...args.join(" ").toLowerCase()]
      .map((character) => (/[a-z]/.test(character) ? `:regional_indicator_${character}:` : SPECIAL[character] ?? character))
      .join("");
    return message.channel.send({ content: truncate(text, 2000), allowedMentions: { parse: [] } });
  },
};
