const { EmbedBuilder } = require("discord.js");
const { searchMal } = require("../../classes/anime");
const { truncate } = require("../../classes/util");

const names = (list) => list?.map((entry) => entry.name).join(", ");

module.exports = {
  name: "anime",
  description: "Get advanced info about an anime",
  usage: "<title>",
  async execute(message, args) {
    const query = args.join(" ");
    if (!query) return message.reply("Please add a search query!");
    const anime = await searchMal(query, { adult: message.channel.nsfw });
    if (!anime) return message.reply("No anime found");
    const fields = {
      Premiered: anime.season && `${anime.season} ${anime.year}`,
      Broadcast: anime.broadcast?.string,
      Genres: names(anime.genres),
      "English Title": anime.title_english,
      "Japanese Title": anime.title_japanese,
      Type: anime.type,
      Episodes: anime.episodes,
      Rating: anime.rating,
      Aired: anime.aired?.string,
      Score: anime.score,
      Favorite: anime.favorites,
      Ranked: anime.rank && `#${anime.rank}`,
      Duration: anime.duration,
      Studios: names(anime.studios),
      Popularity: anime.popularity && `#${anime.popularity}`,
      Members: anime.members,
      "Score Stats": anime.scored_by && `scored by ${anime.scored_by.toLocaleString("en-US")} users`,
      Source: anime.source,
      Synonyms: anime.title_synonyms?.join(", "),
      Status: anime.status,
      Identifier: anime.mal_id,
    };
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: truncate(`${anime.site} search result for ${query}`, 256) })
          .setTitle(truncate(anime.title, 256))
          .setURL(anime.url)
          .setThumbnail(anime.images.jpg.large_image_url)
          .setColor("Random")
          .addFields(Object.entries(fields).map(([name, value]) => ({ name, value: `\`${truncate(value || "Unknown", 1000)}\``, inline: true })))
          .setTimestamp()
          .setFooter({ text: `Requested ${message.member.displayName}`, iconURL: message.author.displayAvatarURL() }),
      ],
    });
  },
};
