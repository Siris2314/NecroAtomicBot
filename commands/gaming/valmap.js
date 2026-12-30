const { GameError, findByName, guarded, reply } = require("../../classes/gaming");
const { random, truncate } = require("../../classes/util");
const { getMaps, valorantCard } = require("../../classes/valorant");

module.exports = {
  name: "valmap",
  description: "Shows the layout of a Valorant map, or picks one for you",
  usage: "<prefix> valmap <map>, or <prefix> valmap random",
  execute: guarded(async (message, args) => {
    // The practice range and similar places have no layout.
    const maps = (await getMaps()).filter(({ displayIcon }) => displayIcon);
    if (!args.length) return reply(message, valorantCard().setTitle("Valorant maps").setDescription(`${truncate(maps.map(({ displayName }) => displayName).sort().join(" · "), 3000)}\n\nAdd a name to see the layout, or \`random\` to let me pick.`));
    const isRandom = args.length === 1 && args[0].toLowerCase() === "random";
    const map = isRandom ? random(maps.filter(({ tacticalDescription }) => tacticalDescription)) ?? random(maps) : findByName(maps, args.join(" "), ({ displayName }) => displayName);
    if (!map) throw new GameError("I don't know that map.");
    return reply(message, valorantCard().setAuthor({ name: isRandom ? "🎲 You play on" : "Map" }).setTitle(map.displayName).setDescription(map.tacticalDescription || null).setThumbnail(map.splash).setImage(map.displayIcon));
  }),
};
