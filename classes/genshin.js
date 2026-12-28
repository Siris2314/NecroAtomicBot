// Genshin Impact data from assets/genshin.json (see scripts/update-genshin.js).
const { EmbedBuilder } = require("discord.js");
const data = require("../assets/genshin.json");
const { truncate } = require("./util");

const normalise = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Exact name first, then a name that starts with or contains the text. */
function find(collection, text) {
  const query = normalise(text);
  if (!query) return null;
  const entries = Object.values(collection);
  return (
    entries.find((entry) => normalise(entry.name) === query) ??
    entries.find((entry) => normalise(entry.name).startsWith(query)) ??
    entries.find((entry) => normalise(entry.name).includes(query)) ??
    null
  );
}

const iconUrl = ({ icon }) => (icon ? `https://enka.network/ui/${icon}.png` : null);

/** One embed per group of abilities. */
const abilityPages = (title, character, groups) =>
  groups.filter((group) => group.length).map((group, i, { length }) =>
    new EmbedBuilder()
      .setTitle(`${character.name}'s ${title}${length > 1 ? ` (${i + 1}/${length})` : ""}`)
      .setThumbnail(iconUrl(character))
      .setColor("Random")
      .addFields(group.map((ability) => ({ name: truncate(ability.name, 256), value: truncate(ability.description, 1024) })))
  );

module.exports = {
  abilityPages,
  findArtifact: (text) => find(data.artifacts, text),
  findCharacter: (text) => find(data.characters, text),
  iconUrl,
};
