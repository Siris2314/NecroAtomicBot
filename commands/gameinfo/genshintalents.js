const { abilityPages, findCharacter } = require("../../classes/genshin");
const paginate = require("../../classes/paginator");

module.exports = {
  name: "genshintalents",
  description: "Returns Talents of a specific Genshin character",
  usage: "<character>",
  async execute(message, args) {
    const data = findCharacter(args.join(" "));
    if (!data?.talents.length) return message.channel.send("Character not in database");
    return paginate(message, abilityPages("Talents", data, [data.talents, data.passives]));
  },
};
