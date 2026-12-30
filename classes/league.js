// League of Legends data: players come from the Riot API, champions and items from Riot's public Data Dragon files.
const { getJSON } = require("./http");
const { GameError, card, remember } = require("./gaming");
const Accounts = require("../schemas/riotAccount");

const COLOR = "#C89B3C";
const DATA = "https://ddragon.leagueoflegends.com";

// region: [name, server, cluster for matches]
const REGIONS = {
  na: ["North America", "na1", "americas"],
  euw: ["Europe West", "euw1", "europe"],
  eune: ["Europe Nordic & East", "eun1", "europe"],
  kr: ["Korea", "kr", "asia"],
  jp: ["Japan", "jp1", "asia"],
  br: ["Brazil", "br1", "americas"],
  lan: ["Latin America North", "la1", "americas"],
  las: ["Latin America South", "la2", "americas"],
  oce: ["Oceania", "oc1", "sea"],
  tr: ["Türkiye", "tr1", "europe"],
  ru: ["Russia", "ru", "europe"],
  me: ["Middle East", "me1", "europe"],
  sea: ["Southeast Asia", "sg2", "sea"],
  tw: ["Taiwan", "tw2", "sea"],
  vn: ["Vietnam", "vn2", "sea"],
};
const REGION_LIST = Object.keys(REGIONS).map((key) => `\`${key}\``).join(" ");

/** Accepts "euw" as well as "euw1". */
function findRegion(text) {
  const key = text.toLowerCase();
  const region = Object.keys(REGIONS).find((name) => name === key || REGIONS[name][1] === key);
  if (!region) throw new GameError(`I don't know the region ${JSON.stringify(text.slice(0, 20))}. Use one of these: ${REGION_LIST}`);
  return region;
}

async function riot(host, path, query) {
  if (!process.env.riot) throw new GameError("The bot has no Riot API key yet, so I cannot look up players.");
  try {
    return await getJSON(`https://${host}.api.riotgames.com${path}`, { query, headers: { "X-Riot-Token": process.env.riot }, timeout: 10_000 });
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      console.error(`[riot] ${error.status} for ${path.split("/").slice(0, 5).join("/")}`);
      throw new GameError("Riot refused the bot's API key. It may have expired, or it does not cover this feature.");
    }
    if (error.status === 429) throw new GameError("Too many Riot lookups right now. Please try again in two minutes.");
    if (error.status >= 500) throw new GameError("Riot's servers have a problem right now. Please try again later.");
    throw error;
  }
}

/** Undefined instead of an error when Riot does not know something. */
const orNothing = (error) => {
  if (error.status === 404) return undefined;
  throw error;
};

const findAccount = remember(30, (id) => {
  const [name, tag] = JSON.parse(id);
  return riot("americas", `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`).catch(orNothing);
});

/** Reads "Some Name#TAG euw". */
function parseRiotId(text) {
  const [, name, tag, region] = text.match(/^\s*([^#]{1,30}?)\s*#\s*([\p{L}\p{N}]{2,5})(?:\s+(\S+))?\s*$/u) ?? [];
  if (!name) throw new GameError("Write the Riot ID with its tag and the region, for example `Hide on bush#KR1 kr`.");
  return { name, tag, region: region ? findRegion(region) : undefined };
}

/**
 * Riot does not allow personal keys in public products. The setting `riotservers` limits player lookups to the
 * Discord servers in it (ids with commas between them) until the bot has a production key. Empty means everywhere.
 */
function assertAllowed(message) {
  const allowed = String(process.env.riotservers ?? "").split(/[\s,]+/).filter(Boolean);
  if (allowed.length && !allowed.includes(message.guild.id)) {
    throw new GameError("League player lookups are not open in this server yet, because the bot is waiting for Riot's approval.");
  }
}

/** The player that the arguments name, or the one that the member saved. */
async function findPlayer(message, args) {
  assertAllowed(message);
  let id;
  const saved = await Accounts.findOne({ User: message.author.id }).lean();
  if (args.length) {
    id = parseRiotId(args.join(" "));
    if (!id.region) {
      if (!saved) throw new GameError(`Add the region behind the Riot ID: ${REGION_LIST}`);
      id.region = saved.Region;
    }
  } else {
    if (!saved) throw new GameError("Write a Riot ID, for example `Hide on bush#KR1 kr`, or save your own with the `lollink` command.");
    id = { name: saved.Name, tag: saved.Tag, region: saved.Region };
  }
  const account = await findAccount(JSON.stringify([id.name.toLowerCase(), id.tag.toLowerCase()]));
  if (!account) throw new GameError("There is no player with that Riot ID.");
  const [regionName, server, cluster] = REGIONS[id.region];
  return { puuid: account.puuid, name: account.gameName ?? id.name, tag: account.tagLine ?? id.tag, region: id.region, regionName, server, cluster };
}

const getSummoner = remember(5, async (key) => {
  const [server, puuid] = key.split(" ");
  return riot(server, `/lol/summoner/v4/summoners/by-puuid/${puuid}`).catch(orNothing);
});
async function summonerOf(player) {
  const summoner = await getSummoner(`${player.server} ${player.puuid}`);
  if (!summoner) throw new GameError(`${player.name}#${player.tag} has no League of Legends account in ${player.regionName}.`);
  return summoner;
}

const getRanks = remember(5, (key) => {
  const [server, puuid] = key.split(" ");
  return riot(server, `/lol/league/v4/entries/by-puuid/${puuid}`);
});
const ranksOf = (player) => getRanks(`${player.server} ${player.puuid}`);

const getMastery = remember(10, (key) => {
  const [server, puuid] = key.split(" ");
  return riot(server, `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top`, { count: 10 });
});
const masteryOf = (player) => getMastery(`${player.server} ${player.puuid}`);

const getMatchIds = remember(2, (key) => {
  const [cluster, puuid] = key.split(" ");
  return riot(cluster, `/lol/match/v5/matches/by-puuid/${puuid}/ids`, { count: 5 });
});
// A finished match never changes.
const getMatch = remember(12 * 60, (key) => {
  const [cluster, id] = key.split(" ");
  return riot(cluster, `/lol/match/v5/matches/${id}`).catch(orNothing);
});
async function matchesOf({ cluster, puuid }) {
  const ids = await getMatchIds(`${cluster} ${puuid}`);
  const matches = await Promise.all(ids.map((id) => getMatch(`${cluster} ${id}`)));
  // Riot does not allow showing custom games without the agreement of the players.
  return matches.filter((match) => match?.info && match.info.gameType !== "CUSTOM_GAME" && match.info.queueId !== 0);
}

const getStatus = remember(2, (server) => riot(server, "/lol/status/v4/platform-data"));

/** @returns {Promise<number[]>} the ids of the free champions on Summoner's Rift */
const getRotation = remember(30, async () => {
  let failure;
  for (const server of ["na1", "euw1", "kr"]) { // all have the same rotation, and one of them is sometimes down
    try {
      const rotation = await riot(server, "/lol/platform/v3/champion-rotations");
      return rotation.sr ?? rotation.freeChampionIds;
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
});

const getVersion = remember(60, async () => (await getJSON(`${DATA}/api/versions.json`))[0]);
const getChampions = remember(60, async () => {
  const version = await getVersion();
  const { data } = await getJSON(`${DATA}/cdn/${version}/data/en_US/champion.json`);
  return Object.values(data).map((champion) => ({ ...champion, number: Number(champion.key), icon: `${DATA}/cdn/${version}/img/champion/${champion.image.full}` }));
});
const getChampion = remember(60, async (id) => {
  const { data } = await getJSON(`${DATA}/cdn/${await getVersion()}/data/en_US/champion/${id}.json`);
  return data[id];
});
const getItems = remember(60, async () => {
  const version = await getVersion();
  const { data } = await getJSON(`${DATA}/cdn/${version}/data/en_US/item.json`);
  return Object.entries(data).map(([id, item]) => ({ ...item, id, icon: `${DATA}/cdn/${version}/img/item/${item.image.full}` }));
});

/** A function that gives the name of a champion for its number. */
async function championNames() {
  const names = new Map((await getChampions()).map(({ number, name }) => [number, name]));
  return (number) => names.get(number) ?? `Champion ${number}`;
}

const iconOf = async (summoner) => `${DATA}/cdn/${await getVersion()}/img/profileicon/${summoner.profileIconId}.png`;

const capital = (text) => text.charAt(0) + text.slice(1).toLowerCase();
/** "Gold II · 45 LP · 60W 52L (54%)" */
function rankText(entry) {
  if (!entry) return "Unranked";
  const { tier, rank, leaguePoints, wins, losses } = entry;
  const division = ["MASTER", "GRANDMASTER", "CHALLENGER"].includes(tier) ? "" : ` ${rank}`;
  const games = wins + losses;
  return `**${capital(tier)}${division}** · ${leaguePoints} LP\n${wins}W ${losses}L${games ? ` (${Math.round((wins / games) * 100)}%)` : ""}`;
}

const QUEUES = {
  400: "Draft", 420: "Ranked Solo", 430: "Blind", 440: "Ranked Flex", 450: "ARAM", 480: "Swiftplay", 490: "Quickplay",
  700: "Clash", 720: "ARAM Clash", 900: "ARURF", 1020: "One for All", 1300: "Nexus Blitz", 1400: "Ultimate Spellbook", 1700: "Arena", 1710: "Arena",
  1900: "URF", 2400: "ARAM: Mayhem",
};
const queueName = ({ queueId, gameMode }) => QUEUES[queueId] ?? (queueId >= 830 && queueId <= 890 ? "Co-op vs. AI" : capital(gameMode ?? "Game"));

const leagueCard = () => card(COLOR);

module.exports = {
  Accounts, DATA, REGIONS, REGION_LIST, championNames, findPlayer, findRegion, getChampion, getChampions, getItems, getRotation, getStatus, iconOf,
  leagueCard, masteryOf, matchesOf, parseRiotId, queueName, rankText, ranksOf, summonerOf,
};
