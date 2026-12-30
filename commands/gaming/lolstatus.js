const { guarded, reply } = require("../../classes/gaming");
const { Accounts, REGIONS, findRegion, getStatus, leagueCard } = require("../../classes/league");
const { truncate } = require("../../classes/util");

const english = (texts) => (texts?.find(({ locale }) => locale === "en_US") ?? texts?.[0])?.content;

module.exports = {
  name: "lolstatus",
  description: "Shows problems and maintenance of the League of Legends servers",
  usage: "[region]",
  execute: guarded(async (message, [text]) => {
    const region = text ? findRegion(text) : (await Accounts.findOne({ User: message.author.id }).lean())?.Region ?? "na";
    const [name, server] = REGIONS[region];
    const { incidents = [], maintenances = [] } = await getStatus(server);
    const lines = [...maintenances.map((entry) => ["🛠️", entry]), ...incidents.map((entry) => ["⚠️", entry])].map(
      ([icon, entry]) => `${icon} **${english(entry.titles) ?? "Problem"}**\n${truncate(english(entry.updates?.[0]?.translations) ?? "", 400)}`
    );
    return reply(message, leagueCard().setTitle(`League of Legends in ${name}`).setDescription(truncate(lines.join("\n\n"), 4000) || "✅ Riot reports no problems."));
  }),
};
