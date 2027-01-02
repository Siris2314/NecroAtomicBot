const { GameError, findByName, guarded, reply } = require("../../classes/gaming");
const paginate = require("../../classes/paginator");
const { getHero, getHeroes, rivalsCard } = require("../../classes/rivals");
const { chunk, random, truncate } = require("../../classes/util");

const PAGE_SIZE = 10;

module.exports = {
  name: "rivalshero",
  description: "Shows a Marvel Rivals hero and their abilities, or picks one for you",
  usage: "<prefix> rivalshero <hero>, or <prefix> rivalshero random",
  execute: guarded(async (message, args) => {
    const heroes = await getHeroes();
    if (!args.length) {
      const embed = rivalsCard().setTitle("Marvel Rivals heroes").setDescription("Add a name to see the abilities, or `random` to let me pick.");
      for (const role of ["Vanguard", "Duelist", "Strategist"]) {
        const list = heroes.filter(({ roles }) => roles.includes(role)).map(({ name }) => name);
        embed.addFields({ name: `${role}s`, value: truncate(list.join(", "), 1024) || "None" });
      }
      return reply(message, embed);
    }
    const isRandom = args.length === 1 && args[0].toLowerCase() === "random";
    const hero = isRandom ? random(heroes) : findByName(heroes, args.join(" "));
    if (!hero) throw new GameError("I don't know that hero.");
    const { description, forms } = await getHero(hero.name);

    const page = (form, skills) => {
      const embed = rivalsCard()
        .setAuthor({ name: `${isRandom ? "🎲 You play · " : ""}${hero.roles.join(" · ")}` })
        .setTitle(form ? `${hero.name} · ${form}` : hero.name)
        .setURL(hero.url)
        .setThumbnail(hero.image)
        .setDescription(truncate(description, 400) || null);
      return embed.addFields(
        skills.map((skill) => ({
          name: truncate([skill.key, skill.name].filter(Boolean).join(" · "), 256),
          value: [truncate(skill.description, 250), skill.stats.length ? `*${truncate(skill.stats.join(" · "), 180)}*` : ""].filter(Boolean).join("\n") || "\u200b",
        }))
      );
    };
    const pages = forms.flatMap(({ name, skills }) => chunk(skills, PAGE_SIZE).map((part) => page(name, part)));
    return paginate(message, pages.length ? pages : [page(null, [])]);
  }),
};
