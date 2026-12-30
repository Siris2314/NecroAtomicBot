const { GameError, findByName, guarded, plain, reply } = require("../../classes/gaming");
const { getItems, leagueCard } = require("../../classes/league");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "lolitem",
  description: "Shows the price, stats and recipe of a League of Legends item",
  usage: "<item>",
  execute: guarded(async (message, args) => {
    if (!args.length) throw new GameError("Write the name of an item, for example `lolitem infinity edge`.");
    const items = await getItems();
    // Other maps have copies of the same items, so the ones of Summoner's Rift come first.
    const onRift = items.filter((item) => item.maps?.["11"] && item.gold.purchasable);
    const item = findByName(onRift, args.join(" "), ({ name }) => plain(name)) ?? findByName(items, args.join(" "), ({ name }) => plain(name));
    if (!item) throw new GameError("I don't know that item.");
    const nameOf = (id) => plain(items.find((other) => other.id === id)?.name ?? id);
    const embed = leagueCard()
      .setAuthor({ name: "Item" })
      .setTitle(plain(item.name))
      .setThumbnail(item.icon)
      .setDescription(truncate(plain(item.description) || plain(item.plaintext) || "No description", 2000))
      .addFields({ name: "Price", value: item.gold.total ? `${item.gold.total} gold (sells for ${item.gold.sell})` : "Free", inline: true });
    if (item.from?.length) embed.addFields({ name: "Built from", value: truncate(item.from.map(nameOf).join(", "), 1024), inline: true });
    if (item.into?.length) embed.addFields({ name: "Builds into", value: truncate(item.into.map(nameOf).join(", "), 1024) });
    return reply(message, embed);
  }),
};
