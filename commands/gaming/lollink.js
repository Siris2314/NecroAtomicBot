const { guarded, reply } = require("../../classes/gaming");
const { Accounts, findPlayer, leagueCard, summonerOf } = require("../../classes/league");

module.exports = {
  name: "lollink",
  description: "Saves your Riot ID, so that the League commands work without typing it",
  usage: "<prefix> lollink <name#tag> [region], or <prefix> lollink remove",
  execute: guarded(async (message, args) => {
    const User = message.author.id;
    if (args.length === 1 && args[0].toLowerCase() === "remove") {
      const { deletedCount } = await Accounts.deleteOne({ User });
      return reply(message, leagueCard().setDescription(deletedCount ? "🗑️ I removed your Riot ID." : "You have no saved Riot ID."));
    }
    const player = await findPlayer(message, args);
    await summonerOf(player);
    await Accounts.updateOne({ User }, { $set: { Name: player.name, Tag: player.tag, Region: player.region } }, { upsert: true });
    return reply(message, leagueCard().setDescription(`✅ Saved **${player.name}#${player.tag}** (${player.regionName}). Now you can use \`lolprofile\`, \`lolmatches\`, \`lolmastery\` and \`lollive\` without a name.`));
  }),
};
