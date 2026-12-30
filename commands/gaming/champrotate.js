const { guarded, reply } = require("../../classes/gaming");
const { championNames, getRotation, leagueCard } = require("../../classes/league");

module.exports = {
  name: "champrotate",
  description: "Shows this week's free champions in League of Legends",
  execute: guarded(async (message) => {
    const [rotation, nameOf] = await Promise.all([getRotation(), championNames()]);
    const names = rotation.map(nameOf).sort((a, b) => a.localeCompare(b));
    return reply(message, leagueCard().setTitle("Free champions this week").setDescription(names.join(" · ")));
  }),
};
