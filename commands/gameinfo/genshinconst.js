const { abilityPages, findCharacter } = require("../../classes/genshin");
const paginate = require("../../classes/paginator");

module.exports = {
  name: "genshinconst",
  description: "Returns the constellation of a character",
  usage: "<character>",
  async execute(message, args) {
    const data = findCharacter(args.join(" "));
    if (!data?.constellations.length) return message.channel.send("Character not in database");
    const levels = data.constellations.map(({ name, description }, i) => ({ name: `Constellation ${i + 1}: ${name}`, description }));
    return paginate(message, abilityPages("Constellations", data, [levels.slice(0, 3), levels.slice(3)]));
  },
};
