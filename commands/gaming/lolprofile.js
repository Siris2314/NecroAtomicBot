const { guarded, reply } = require("../../classes/gaming");
const { capital, challengesOf, championNames, findPlayer, iconOf, leagueCard, masteryOf, rankText, ranksOf, summonerOf } = require("../../classes/league");

module.exports = {
  name: "lolprofile",
  description: "Shows the level, ranks and best champions of a League of Legends player",
  usage: "[name#tag] [region]",
  execute: guarded(async (message, args) => {
    const player = await findPlayer(message, args);
    const summoner = await summonerOf(player);
    const [ranks, mastery, nameOf, icon, challenges] = await Promise.all([
      ranksOf(player), masteryOf(player), championNames(), iconOf(summoner),
      challengesOf(player).catch(() => undefined), // only an extra
    ]);
    const total = challenges?.totalPoints;
    const queue = (type) => rankText(ranks.find(({ queueType }) => queueType === type));
    return reply(
      message,
      leagueCard()
        .setAuthor({ name: "League of Legends" })
        .setTitle(`${player.name}#${player.tag}`)
        .setDescription(`Level ${summoner.summonerLevel} · ${player.regionName}`)
        .setThumbnail(icon)
        .addFields(
          { name: "Ranked Solo", value: queue("RANKED_SOLO_5x5"), inline: true },
          { name: "Ranked Flex", value: queue("RANKED_FLEX_SR"), inline: true },
          {
            name: "Best champions",
            value: mastery.slice(0, 3).map((entry) => `${nameOf(entry.championId)} · Mastery ${entry.championLevel} · ${entry.championPoints.toLocaleString("en-US")} points`).join("\n") || "None yet",
          },
          ...(total?.current ? [{ name: "Challenges", value: `**${capital(total.level)}** · ${total.current.toLocaleString("en-US")} points` }] : [])
        )
    );
  }),
};
