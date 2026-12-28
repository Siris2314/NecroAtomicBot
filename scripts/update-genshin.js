// Writes assets/genshin.json from the genshin-db package. The package itself needs more than
// 600 MB of memory, which is too much for a small server. Run it after a new Genshin version:
//   npm install --no-save genshin-db && node scripts/update-genshin.js
const fs = require("node:fs");
const path = require("node:path");
const db = require("genshin-db");

const pick = (source, keys) => Object.fromEntries(keys.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));
const all = (folder) => db[folder]("names", { matchCategories: true, verboseCategories: true });
const ability = (value) => value && pick(value, ["name", "description"]);

const data = { characters: {}, artifacts: {} };
for (const character of all("characters")) {
  const talents = db.talents(character.name);
  const constellations = db.constellations(character.name);
  data.characters[character.name] = {
    ...pick(character, [
      "name", "title", "description", "weaponText", "gender", "rarity", "birthday", "elementText", "affiliation", "region", "substatText", "constellation",
    ]),
    icon: character.images.filename_icon,
    talents: talents ? ["combat1", "combat2", "combat3"].map((key) => ability(talents[key])).filter(Boolean) : [],
    passives: talents ? ["passive1", "passive2", "passive3", "passive4"].map((key) => ability(talents[key])).filter(Boolean) : [],
    constellations: constellations ? [1, 2, 3, 4, 5, 6].map((i) => ability(constellations[`c${i}`])) : [],
  };
}
for (const set of all("artifacts")) {
  data.artifacts[set.name] = {
    ...pick(set, ["name", "effect1Pc", "effect2Pc", "effect4Pc"]),
    rarity: Math.max(...set.rarityList),
    icon: set.images.filename_flower ?? set.images.filename_circlet,
  };
}

fs.writeFileSync(path.join(__dirname, "..", "assets", "genshin.json"), JSON.stringify(data));
console.log(`${Object.keys(data.characters).length} characters, ${Object.keys(data.artifacts).length} artifact sets`);
