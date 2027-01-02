const { GameError, findByName, guarded, reply } = require("../../classes/gaming");
const { getMapText, getMaps, rivalsCard } = require("../../classes/rivals");
const { random, truncate } = require("../../classes/util");

module.exports = {
  name: "rivalsmap",
  description: "Shows a Marvel Rivals map, or picks one for you",
  usage: "<prefix> rivalsmap <map>, or <prefix> rivalsmap random",
  execute: guarded(async (message, args) => {
    const maps = await getMaps();
    if (!args.length) {
      const embed = rivalsCard().setTitle("Marvel Rivals maps").setDescription("Add a name to see the map, or `random` to let me pick.");
      for (const [mode, list] of Map.groupBy(maps, ({ modes }) => modes[0])) embed.addFields({ name: mode, value: truncate(list.map(({ name }) => name).join("\n"), 1024) });
      return reply(message, embed);
    }
    const isRandom = args.length === 1 && args[0].toLowerCase() === "random";
    const map = isRandom ? random(maps) : findByName(maps, args.join(" "));
    if (!map) throw new GameError("I don't know that map.");
    return reply(
      message,
      rivalsCard()
        .setAuthor({ name: `${isRandom ? "🎲 You play on · " : ""}${map.modes.join(" · ")}` })
        .setTitle(map.name)
        .setURL(map.url)
        .setDescription(truncate(await getMapText(map.name), 1000) || null)
        .setImage(map.image)
    );
  }),
};
