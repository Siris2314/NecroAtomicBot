const { GameError, findByName, guarded, plain, reply } = require("../../classes/gaming");
const { random, truncate } = require("../../classes/util");
const { getAgents, valorantCard } = require("../../classes/valorant");

const KEYS = { Ability1: "Q", Ability2: "E", Grenade: "C", Ultimate: "X", Passive: "Passive" };

module.exports = {
  name: "valagent",
  description: "Shows a Valorant agent and their abilities, or picks one for you",
  usage: "<prefix> valagent <agent>, or <prefix> valagent random",
  execute: guarded(async (message, args) => {
    const agents = await getAgents();
    if (!args.length) {
      const roles = Map.groupBy(agents, (agent) => agent.role?.displayName ?? "Other");
      const embed = valorantCard().setTitle("Valorant agents").setDescription("Add a name to see the abilities, or `random` to let me pick.");
      for (const [role, list] of roles) embed.addFields({ name: role, value: truncate(list.map(({ displayName }) => displayName).sort().join(", "), 1024) });
      return reply(message, embed);
    }
    const isRandom = args.length === 1 && args[0].toLowerCase() === "random";
    const agent = isRandom ? random(agents) : findByName(agents, args.join(" "), ({ displayName }) => displayName);
    if (!agent) throw new GameError("I don't know that agent.");
    return reply(
      message,
      valorantCard()
        .setAuthor({ name: isRandom ? "🎲 You play" : agent.role?.displayName ?? "Agent" })
        .setTitle(agent.displayName)
        .setDescription(truncate(plain(agent.description), 1000) || null)
        .setThumbnail(agent.displayIcon)
        .addFields(agent.abilities.map((ability) => ({ name: `${KEYS[ability.slot] ?? ability.slot} · ${ability.displayName}`, value: truncate(plain(ability.description), 700) || "\u200b" })))
    );
  }),
};
