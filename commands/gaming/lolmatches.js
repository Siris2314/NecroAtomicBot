const { guarded, reply } = require("../../classes/gaming");
const { championNames, findPlayer, leagueCard, matchesOf, queueName } = require("../../classes/league");
const { formatSeconds } = require("../../classes/util");

module.exports = {
  name: "lolmatches",
  description: "Shows the latest League of Legends games of a player",
  usage: "[name#tag] [region]",
  execute: guarded(async (message, args) => {
    const player = await findPlayer(message, args);
    const [matches, nameOf] = await Promise.all([matchesOf(player), championNames()]);
    const lines = matches.flatMap(({ info }) => {
      const me = info.participants.find(({ puuid }) => puuid === player.puuid);
      if (!me) return [];
      const result = me.gameEndedInEarlySurrender ? "⬜ Remake" : me.win ? "🟦 Win" : "🟥 Loss";
      const farm = (me.totalMinionsKilled ?? 0) + (me.neutralMinionsKilled ?? 0);
      const ended = Math.floor((info.gameEndTimestamp ?? info.gameCreation) / 1000);
      return `**${result}** · ${nameOf(me.championId)} · **${me.kills}/${me.deaths}/${me.assists}**\n${queueName(info)} · ${formatSeconds(info.gameDuration)} · ${farm} CS · <t:${ended}:R>`;
    });
    return reply(
      message,
      leagueCard()
        .setAuthor({ name: "Latest games" })
        .setTitle(`${player.name}#${player.tag}`)
        .setDescription(lines.join("\n\n") || `I found no recent games in ${player.regionName}.`)
    );
  }),
};
