const { GameError, findByName, guarded, plain, reply } = require("../../classes/gaming");
const { DATA, getChampion, getChampions, leagueCard } = require("../../classes/league");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "lolchamp",
  description: "Shows the abilities of a League of Legends champion",
  usage: "<champion>",
  execute: guarded(async (message, args) => {
    if (!args.length) throw new GameError("Write the name of a champion, for example `lolchamp ahri`.");
    const found = findByName(await getChampions(), args.join(" "));
    if (!found) throw new GameError("I don't know that champion.");
    const champion = await getChampion(found.id);
    const ability = (key, { name, description }) => ({ name: `${key} · ${name}`, value: truncate(plain(description), 500) || "\u200b" });
    return reply(
      message,
      leagueCard()
        .setAuthor({ name: champion.tags.join(" · ") || "Champion" })
        .setTitle(`${champion.name}, ${champion.title}`)
        .setThumbnail(found.icon)
        .setImage(`${DATA}/cdn/img/champion/splash/${champion.id}_0.jpg`)
        .addFields(ability("Passive", champion.passive), ...champion.spells.map((spell, index) => ability("QWER"[index] ?? "Ability", spell)))
    );
  }),
};
