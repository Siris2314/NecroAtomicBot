// Agents, weapons and maps of Valorant from valorant-api.com, a free community project that needs no key.
// Riot only gives player data to approved apps where every player signs in, so there are no ranks or matches here.
const { getJSON } = require("./http");
const { card, remember } = require("./gaming");

const load = (path, query) => remember(6 * 60, async () => (await getJSON(`https://valorant-api.com/v1/${path}`, { query })).data);

module.exports = {
  getAgents: load("agents", { isPlayableCharacter: true }),
  getMaps: load("maps"),
  getWeapons: load("weapons"),
  valorantCard: () => card("#FF4655"),
};
