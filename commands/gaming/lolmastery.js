const { guarded, reply } = require("../../classes/gaming");
const { championNames, findPlayer, leagueCard, masteryOf } = require("../../classes/league");

module.exports = {
  name: "lolmastery",
  description: "Shows the ten champions that a League of Legends player has mastered most",
  usage: "[name#tag] [region]",
  execute: guarded(async (message, args) => {
    const player = await findPlayer(message, args);
    const [mastery, nameOf] = await Promise.all([masteryOf(player), championNames()]);
    const lines = mastery.map((entry, index) => `\`${index + 1}.\` **${nameOf(entry.championId)}** · Mastery ${entry.championLevel} · ${entry.championPoints.toLocaleString("en-US")} points`);
    return reply(
      message,
      leagueCard()
        .setAuthor({ name: "Champion mastery" })
        .setTitle(`${player.name}#${player.tag}`)
        .setDescription(lines.join("\n") || `I found no champions in ${player.regionName}.`)
    );
  }),
};
