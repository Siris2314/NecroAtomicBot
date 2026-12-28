const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const DATA = "https://ddragon.leagueoflegends.com";
const SERVERS = ["na1", "euw1", "kr"]; // all have the same rotation, and one of them is sometimes down

/** @returns {Promise<number[]>} the ids of the free champions on Summoner's Rift */
async function getRotation() {
  let failure;
  for (const server of SERVERS) {
    try {
      const rotation = await getJSON(`https://${server}.api.riotgames.com/lol/platform/v3/champion-rotations`, {
        headers: { "X-Riot-Token": process.env.riot },
      });
      return rotation.sr ?? rotation.freeChampionIds;
    } catch (error) {
      if (error.status === 401 || error.status === 403) throw error; // the key is wrong everywhere
      failure = error;
    }
  }
  throw failure;
}

module.exports = {
  name: "champrotate",
  description: "Shows Current Free Champion Rotation(LoL)",
  async execute(message) {
    if (!process.env.riot) return message.channel.send("This command needs a key from https://developer.riotgames.com in the `riot` setting.");
    const [rotation, [version]] = await Promise.all([getRotation(), getJSON(`${DATA}/api/versions.json`)]);
    const { data } = await getJSON(`${DATA}/cdn/${version}/data/en_US/champion.json`);
    const names = new Map(Object.values(data).map((champion) => [Number(champion.key), champion.name]));
    const list = rotation.map((id, i) => `${i + 1}) ${names.get(id) ?? `Champion ${id}`}`);
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .addFields(
            { name: "Free champion rotation:", value: `\`\`\`${truncate(list.join("\n"), 1010)}\`\`\``, inline: true },
            { name: "Powered by:", value: "[developer.riotgames.com](https://developer.riotgames.com/)" }
          )
          .setTimestamp()
          .setColor("#FF0000"),
      ],
    });
  },
};
