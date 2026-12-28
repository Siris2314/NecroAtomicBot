const { ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const { anilistEmbed, searchAnilist, trailerUrl } = require("../../classes/anime");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "animesr",
  description: "search an anime!",
  usage: "<title>",
  async execute(message, args) {
    const title = args.join(" ");
    if (!title) return message.channel.send("Please provide a title to search for");
    const results = await searchAnilist("ANIME", title, 5, { adult: message.channel.nsfw });
    if (!results.length) return message.channel.send({ content: `I was unable to find any anime called *${title}*`, allowedMentions: { parse: [] } });

    const menu = new StringSelectMenuBuilder()
      .setCustomId("animesr")
      .setPlaceholder("Select an anime!")
      .addOptions(results.map((media, i) => ({ label: truncate(media.title.romaji, 100), value: String(i) })));
    const answer = await message.channel.send({
      content: `I found ${results.length} possible matches:`,
      components: [new ActionRowBuilder().addComponents(menu)],
    });
    const collector = answer.createMessageComponentCollector({ filter: (i) => i.user.id === message.author.id, idle: 120_000 });
    collector.on("collect", (i) => {
      const media = results[Number(i.values[0])];
      const trailer = trailerUrl(media);
      i.update({ content: trailer ? `📹 Trailer: <${trailer}>` : "", embeds: [anilistEmbed(media)] }).catch(console.error);
    });
    collector.on("end", () => answer.edit({ components: [] }).catch(() => {}));
    return undefined;
  },
};
