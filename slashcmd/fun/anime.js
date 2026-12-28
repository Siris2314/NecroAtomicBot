const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { malCharacters, malStaff, searchMal } = require("../../classes/anime");
const { truncate } = require("../../classes/util");

const block = (lines) => `\`\`\`${truncate(lines?.slice(0, 15).join("\n") || "None", 1000)}\`\`\``;

module.exports = {
  name: "anime",
  description: "Search for an anime",
  options: [{ name: "query", description: "The name of the anime", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const anime = await searchMal(interaction.options.getString("query"), { adult: interaction.channel.nsfw });
    if (!anime) return interaction.followUp("No anime found");
    const [characters, staff] = await Promise.all([malCharacters(anime.mal_id).catch(() => []), malStaff(anime.mal_id).catch(() => [])]);
    const pair = (title, values) => ({
      name: `__${title}:__`,
      value: Object.entries(values).map(([name, value]) => `**${name}:** ${value ?? "Unknown"}`).join("\n"),
      inline: true,
    });
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor("Random")
          .setTitle(truncate(anime.title, 256))
          .setURL(anime.url)
          .setDescription(truncate(anime.synopsis, 2000) || "No description")
          .addFields(
            pair("Score", { Score: anime.score, "Scored by": anime.scored_by }),
            pair("Rank and Popularity", { Rank: anime.rank, Popularity: anime.popularity }),
            pair("Members and Favorites", { Members: anime.members, Favorites: anime.favorites }),
            pair("Episodes and Durations", { Episodes: anime.episodes, Duration: anime.duration }),
            pair("Aired and Broadcast", { Aired: anime.aired?.string, Broadcast: anime.broadcast?.string }),
            pair("Source And Ratings", { Source: anime.source, Rating: anime.rating }),
            { name: "__Characters And Roles:__", value: block(characters.map(({ character, role }) => `${character.name}: ${role}`)) },
            { name: "__Staff And Role:__", value: block(staff.map(({ person, positions }) => `${person.name}: ${positions.join(", ")}`)) },
            { name: "__Producers:__", value: block(anime.producers?.map((producer) => producer.name)) }
          )
          .setImage(anime.images.jpg.large_image_url),
      ],
    });
  },
};
