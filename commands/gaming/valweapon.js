const { GameError, findByName, guarded, reply } = require("../../classes/gaming");
const { truncate } = require("../../classes/util");
const { getWeapons, valorantCard } = require("../../classes/valorant");

const round = (number) => Math.round(number * 10) / 10;

module.exports = {
  name: "valweapon",
  description: "Shows the price and damage of a Valorant weapon",
  usage: "<weapon or type>",
  execute: guarded(async (message, args) => {
    const weapons = await getWeapons();
    if (!args.length) return reply(message, valorantCard().setTitle("Valorant weapons").setDescription(`${truncate(weapons.map(({ displayName }) => displayName).join(" · "), 3000)}\n\nAdd a name to see the damage.`));
    const weapon = findByName(weapons, args.join(" "), ({ displayName }) => displayName);
    const inShop = weapons.filter(({ shopData }) => shopData?.category);
    // The shop calls its groups "Rifles" or "Pistols", and the weapons themselves say "Assault Rifles" or "Sidearms".
    const like = (nameOf) => findByName(inShop, args.join(" "), nameOf);
    const type = weapon ? undefined : (like(({ shopData }) => shopData.category) ?? like(({ shopData }) => shopData.categoryText))?.shopData.category;
    if (type) {
      const lines = inShop.filter(({ shopData }) => shopData.category === type).map(({ displayName, shopData }) => `**${displayName}** · ${shopData.cost ? `${shopData.cost} credits` : "Free"}`);
      return reply(message, valorantCard().setTitle(type).setDescription(lines.join("\n")));
    }
    if (!weapon) throw new GameError("I don't know that weapon.");
    const { weaponStats: stats, shopData: shop } = weapon;
    const embed = valorantCard()
      .setAuthor({ name: shop?.categoryText ?? weapon.category?.split("::").at(-1) ?? "Weapon" })
      .setTitle(weapon.displayName)
      .setImage(weapon.displayIcon)
      .addFields({ name: "Price", value: shop?.cost ? `${shop.cost} credits` : "Free", inline: true });
    if (stats) {
      embed.addFields(
        { name: "Fire rate", value: `${round(stats.fireRate)} per second`, inline: true },
        { name: "Magazine", value: `${stats.magazineSize} (reload ${round(stats.reloadTimeSeconds)} s)`, inline: true }
      );
      if (stats.damageRanges?.length) {
        const lines = stats.damageRanges.map((range) => `**${range.rangeStartMeters}–${range.rangeEndMeters} m:** head ${round(range.headDamage)} · body ${round(range.bodyDamage)} · legs ${round(range.legDamage)}`);
        embed.addFields({ name: "Damage", value: truncate(lines.join("\n"), 1024) });
      }
    }
    return reply(message, embed);
  }),
};
