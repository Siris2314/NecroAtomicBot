const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

module.exports = {
  name: "movie",
  description: "Returns IMDB Data on a Movie",
  usage: "<title>",
  async execute(message, args) {
    const title = args.join(" ");
    if (!title) return message.channel.send("Please provide a movie, for example `movie John Wick`");
    if (!process.env.imdb) return message.channel.send("This command needs a free key from https://www.omdbapi.com/apikey.aspx in the `imdb` setting.");
    const movie = await getJSON("https://www.omdbapi.com/", { query: { t: title, apikey: process.env.imdb } });
    if (movie.Response === "False") return message.channel.send(movie.Error ?? "Movie not found!");

    const rating = (source) => movie.Ratings?.find((entry) => entry.Source === source)?.Value;
    const fields = {
      Year: movie.Year,
      "Parental Rating": movie.Rated,
      "Release Date": movie.Released,
      Runtime: movie.Runtime,
      "Rating(IMDB)": rating("Internet Movie Database"),
      "Rating(Rotten Tomatoes)": rating("Rotten Tomatoes"),
      "Rating(Metacritic)": rating("Metacritic"),
      Genre: movie.Genre,
      Director: movie.Director,
      Writers: movie.Writer,
      Actors: movie.Actors,
      Language: movie.Language,
      "Country of Origin": movie.Country,
    };
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(truncate(movie.Title, 256))
          .setURL(`https://www.imdb.com/title/${movie.imdbID}/`)
          .setDescription(`Summary:\n**${truncate(movie.Plot, 4000)}**`)
          .addFields(Object.entries(fields).map(([name, value]) => ({ name: `**${name}:**`, value: `\`${truncate(value || "N/A", 1000)}\``, inline: true })))
          .setImage(/^https?:/.test(movie.Poster) ? movie.Poster : null)
          .setColor("Random"),
      ],
    });
  },
};
