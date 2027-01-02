const { GameError, guarded, reply } = require("../../classes/gaming");
const { championNames, findPlayer, leagueCard, liveGameOf, queueName } = require("../../classes/league");
const { truncate } = require("../../classes/util");

const TEAMS = { 100: "🟦 Blue team", 200: "🟥 Red team" };

module.exports = {
  name: "lollive",
  description: "Shows the League of Legends game that a player is in right now",
  usage: "[name#tag] [region]",
  execute: guarded(async (message, args) => {
    const player = await findPlayer(message, args);
    const [game, nameOf] = await Promise.all([liveGameOf(player), championNames()]);
    // Riot does not allow showing custom games without the agreement of the players.
    if (!game || !game.gameQueueConfigId || game.gameType === "CUSTOM_GAME") throw new GameError(`**${player.name}#${player.tag}** is not in a game right now.`);
    const line = ({ puuid, riotId, championId }) => {
      const champion = `**${nameOf(championId)}**`;
      if (puuid === player.puuid) return `➤ ${champion} · ${player.name}#${player.tag}`;
      return puuid ? `${champion} · ${riotId}` : `${champion} · hidden name`; // Riot leaves out the id of players who hide their name
    };
    const started = game.gameStartTime ? `<t:${Math.floor(game.gameStartTime / 1000)}:R>` : "just now";
    const embed = leagueCard()
      .setAuthor({ name: "Live game" })
      .setTitle(`${player.name}#${player.tag}`)
      .setDescription(`${queueName({ queueId: game.gameQueueConfigId, gameMode: game.gameMode })} · ${player.regionName} · started ${started}`);
    for (const [team, members] of Map.groupBy(game.participants, ({ teamId }) => teamId)) {
      embed.addFields({ name: TEAMS[team] ?? "Players", value: truncate(members.map(line).join("\n"), 1024) });
    }
    const bans = (game.bannedChampions ?? []).filter(({ championId }) => championId > 0).map(({ championId }) => nameOf(championId));
    if (bans.length) embed.addFields({ name: "Bans", value: truncate(bans.join(", "), 1024) });
    return reply(message, embed);
  }),
};
