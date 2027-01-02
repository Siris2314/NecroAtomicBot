const { guarded, reply } = require("../../classes/gaming");
const { Accounts, REGIONS, assertAllowed, findRegion, getLadder, leagueCard } = require("../../classes/league");

module.exports = {
  name: "lolladder",
  description: "Shows the ten best League of Legends players of a region",
  usage: "[region]",
  execute: guarded(async (message, [text]) => {
    assertAllowed(message);
    const region = text ? findRegion(text) : (await Accounts.findOne({ User: message.author.id }).lean())?.Region ?? "na";
    const [name, server] = REGIONS[region];
    const lines = (await getLadder(server)).map(
      ({ name: player, leaguePoints, wins, losses }, index) =>
        `\`${String(index + 1).padStart(2)}.\` **${player}** · ${leaguePoints.toLocaleString("en-US")} LP · ${Math.round((wins / (wins + losses || 1)) * 100)}% of ${wins + losses} games won`
    );
    return reply(
      message,
      leagueCard().setAuthor({ name: "Ranked Solo" }).setTitle(`Best players in ${name}`).setDescription(lines.join("\n") || "Nobody is in Challenger yet this season.")
    );
  }),
};
