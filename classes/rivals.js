// Heroes and maps of Marvel Rivals from the community wiki, which needs no key. The game has no official API.
const { EmbedBuilder } = require("discord.js");
const { GameError, remember } = require("./gaming");
const { BOT_HEADERS, getJSON } = require("./http");

const WIKI = "https://marvelrivals.fandom.com";
const ROLES = { Vanguards: "Vanguard", Duelists: "Duelist", Strategists: "Strategist" };
const KEYS = { lmb: "Left click", rmb: "Right click", mmb: "Middle click" };
const STATS = /^(damage|healing|damage\/healing|cooldown|energy cost|duration|range|ammo|charges|health|.*boost|one-time healing|healing over time)$/i;

const pageUrl = (title) => `${WIKI}/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;

/** All pages that a query finds, also when the wiki sends them in parts. */
async function wikiPages(query) {
  const pages = new Map();
  let next = {};
  for (let part = 0; next && part < 10; part++) {
    let data;
    try {
      data = await getJSON(`${WIKI}/api.php`, { query: { action: "query", format: "json", formatversion: 2, ...query, ...next }, headers: BOT_HEADERS, timeout: 10_000 });
    } catch (error) {
      console.error("rivals:", error.message);
      throw new GameError("The Marvel Rivals wiki is not answering right now. Please try again later.");
    }
    for (const page of data.query?.pages ?? []) {
      const old = pages.get(page.title);
      pages.set(page.title, { ...old, ...page, categories: [...(old?.categories ?? []), ...(page.categories ?? [])] });
    }
    next = data.continue;
  }
  return [...pages.values()];
}

/** Name, picture and categories of every page in a category. */
async function members(category) {
  const pages = await wikiPages({
    generator: "categorymembers", gcmtitle: `Category:${category}`, gcmnamespace: 0, gcmlimit: 50,
    prop: "categories|pageimages", cllimit: "max", piprop: "thumbnail", pithumbsize: 800, pilimit: 50,
  });
  return pages
    .map(({ title, thumbnail, categories }) => ({ name: title, url: pageUrl(title), image: thumbnail?.source ?? null, categories: categories.map((entry) => entry.title.slice("Category:".length)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Pages without a role are lists, side characters and heroes that are not in the game yet.
const getHeroes = remember(6 * 60, async () =>
  (await members("Heroes")).map((hero) => ({ ...hero, roles: Object.keys(ROLES).filter((role) => hero.categories.includes(role)).map((role) => ROLES[role]) })).filter(({ roles }) => roles.length));

// Maps belong to a game mode, such as "Convergence Maps". Others are lobbies.
const getMaps = remember(6 * 60, async () =>
  (await members("Maps")).map((map) => ({ ...map, modes: map.categories.flatMap((entry) => entry.match(/^(.+) Maps$/)?.[1] ?? []) })).filter(({ modes }) => modes.length));

async function texts(titles) {
  const pages = await wikiPages({ prop: "revisions", rvprop: "content", rvslots: "main", titles: titles.join("|") });
  return new Map(pages.map((page) => [page.title, page.revisions?.[0]?.slots.main.content ?? ""]));
}

/** Turns the markup of the wiki into plain text. */
const clean = (text) =>
  String(text ?? "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{\{[^{}]*\}\}\}/g, "")
    // Keys differ between PC and consoles: "{{#switch: | PC = Space | PS5 = X}}"
    .replace(/\{\{#switch:[^{}]*?\|\s*PC\s*=\s*([^|{}]*?)\s*(?:\|[^{}]*)?\}\}/g, (_, key) => KEYS[key.toLowerCase()] ?? key)
    .replace(/\[\[File:[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\{\{ATC\|[^|}]*\|([^}]*)\}\}/g, "$1")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>|'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** The text that the game itself shows about a hero or map. */
const quoteOf = (text) => clean(text.match(/\{\{Quote\|([\s\S]*?)\|[^|]*description\s*\}\}/i)?.[1]);

function parseSkills(text) {
  return text.split(/^\{\{Skill(?=\{\{#switch|\s*\n|\s*\|)/m).slice(1).flatMap((block) => {
    const name = clean(block.match(/^\s*\|\s*name\s*=(.*)$/m)?.[1]);
    if (!name) return [];
    const keyLine = block.match(/^\s*\|\s*key\s*=(.*)$/m)?.[1] ?? "";
    const key = clean(keyLine.match(/PC\s*=([^|}]*)/)?.[1] ?? (keyLine.includes("{{") ? "" : keyLine));
    const description = clean(block.match(/^\s*\|\s*description\s*=([\s\S]*?)(?=<table|^\s*\}\}|^\s*\|)/m)?.[1]);
    const stats = [...block.matchAll(/<td[^>]*>\s*'''(.+?)'''\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g)]
      .map(([, label, value]) => [clean(label), clean(value)])
      .filter(([label, value], i, all) => STATS.test(label) && value && value.length <= 60 && all.findIndex(([other]) => other === label) === i)
      .slice(0, 5)
      .map(([label, value]) => `${label.charAt(0)}${label.slice(1).toLowerCase()}: ${value}`);
    return [{ name, key: KEYS[key.toLowerCase()] ?? key, description, stats }];
  });
}

/** Description and abilities of a hero. Some heroes have several forms with their own abilities. */
const getHero = remember(6 * 60, async (name) => {
  const template = `Template:Abilities/${name}`;
  const pages = await texts([name, template]);
  const main = pages.get(template) ?? "";
  const parts = [...main.matchAll(/\{\{SkillTable\|(?:1=)?([^}|]+)/g)].map(([, title]) => `Template:${title.trim()}`);
  const own = parseSkills(main);
  const forms = own.length ? [{ name: null, skills: own }] : [];
  if (parts.length) {
    const found = await texts(parts);
    for (const title of parts) forms.push({ name: title.split("/").at(-1), skills: parseSkills(found.get(title) ?? "") });
  }
  return { description: quoteOf(pages.get(name) ?? ""), forms: forms.filter(({ skills }) => skills.length) };
});

const getMapText = remember(6 * 60, async (name) => quoteOf((await texts([name])).get(name) ?? ""));

const rivalsCard = () => new EmbedBuilder().setColor("#FFD400").setFooter({ text: "From the Marvel Rivals Wiki (CC BY-SA)" });

module.exports = { getHero, getHeroes, getMaps, getMapText, rivalsCard };
