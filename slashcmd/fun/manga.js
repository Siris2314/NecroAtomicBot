const {
  ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder,
} = require("discord.js");
const { searchManga } = require("../../classes/anime");
const { truncate } = require("../../classes/util");

const titleOf = (manga) => manga.canonicalTitle ?? Object.values(manga.titles).find(Boolean) ?? "Unknown Name";

function mangaEmbed(manga) {
  const details = {
    English: manga.titles.en,
    Japanese: manga.titles.ja_jp,
    Synonyms: manga.abbreviatedTitles?.join(", "),
    Score: manga.averageRating,
    Rating: [manga.ageRating, manga.ageRatingGuide].filter(Boolean).join(" - "),
    Type: manga.mangaType,
    Volumes: manga.volumeCount,
    Chapters: manga.chapterCount,
    Status: manga.status,
    Published: manga.startDate && `${manga.startDate} to ${manga.endDate ?? "?"}`,
    Serialization: manga.serialization,
  };
  return new EmbedBuilder()
    .setColor("#36393E")
    .setTitle(truncate(titleOf(manga), 256))
    .setDescription(truncate(manga.synopsis ?? manga.description, 1500) || null)
    .setThumbnail(manga.posterImage?.original ?? null)
    .addFields({
      name: "__Details__",
      value: truncate(Object.entries(details).map(([name, value]) => `***${name}:*** ${value || "`N/A`"}`).join("\n"), 1024),
    })
    .setImage(manga.coverImage?.small ?? null);
}

module.exports = {
  name: "manga",
  description: "Search for a manga.",
  options: [
    {
      name: "search", description: "Search for a manga", type: ApplicationCommandOptionType.Subcommand,
      options: [{ name: "manga", description: "The manga to search for", type: ApplicationCommandOptionType.String, required: true }],
    },
  ],
  run: async (client, interaction) => {
    const results = (await searchManga(interaction.options.getString("manga"))).filter((manga) => interaction.channel.nsfw || manga.ageRating !== "R18");
    if (!results.length) return interaction.followUp("Nothing was found for the requested manga!");
    const menu = new StringSelectMenuBuilder()
      .setCustomId("manga")
      .setPlaceholder("Select a manga!")
      .addOptions(
        results.map((manga) => ({
          label: truncate(titleOf(manga), 100), description: truncate(manga.synopsis || manga.description || "No description", 100), value: manga.id,
        }))
      );
    const message = await interaction.followUp({
      content: `I found ${results.length} possible matches, please select one of the following:`,
      components: [new ActionRowBuilder().addComponents(menu)],
    });
    const choice = await message.awaitMessageComponent({ filter: (i) => i.user.id === interaction.user.id, time: 60_000 }).catch(() => null);
    if (!choice?.isStringSelectMenu()) return message.edit({ content: "No manga was selected.", components: [] });
    const manga = results.find((entry) => entry.id === choice.values[0]);
    const link = new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("Open in Browser").setURL(`https://kitsu.app/manga/${manga.slug}`);
    return choice.update({ content: "", embeds: [mangaEmbed(manga)], components: [new ActionRowBuilder().addComponents(link)] });
  },
};
