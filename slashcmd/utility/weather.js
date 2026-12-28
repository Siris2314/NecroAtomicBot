const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const { searchImages } = require("../../classes/lookup");

// Weather codes of the World Meteorological Organization.
const CODES = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Freezing fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Light freezing drizzle", 57: "Freezing drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Light freezing rain", 67: "Freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Light rain showers", 81: "Rain showers", 82: "Violent rain showers", 85: "Snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail",
};

module.exports = {
  name: "weather",
  description: "Returns Weather with Image",
  options: [{ name: "location", description: "Location of weather", type: ApplicationCommandOptionType.String, required: true }],
  run: async (client, interaction) => {
    const name = interaction.options.getString("location");
    const { results } = await getJSON("https://geocoding-api.open-meteo.com/v1/search", { query: { name, count: 1 } });
    if (!results?.length) return interaction.followUp("Invalid Location");
    const [place] = results;
    const [{ current }, images] = await Promise.all([
      getJSON("https://api.open-meteo.com/v1/forecast", {
        query: {
          latitude: place.latitude, longitude: place.longitude, temperature_unit: "fahrenheit", wind_speed_unit: "mph",
          current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
        },
      }),
      searchImages(`${place.name} ${place.country ?? ""}`).catch(() => []),
    ]);
    const temperature = (fahrenheit) => `${Math.round(fahrenheit)} °F (${Math.round(((fahrenheit - 32) * 5) / 9)} °C)`;
    return interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle(`Weather in ${[place.name, place.admin1, place.country].filter(Boolean).join(", ")}`)
          .addFields(
            { name: "Temperature", value: temperature(current.temperature_2m) },
            { name: "Feels Like", value: temperature(current.apparent_temperature) },
            { name: "Humidity", value: `${current.relative_humidity_2m}%` },
            { name: "Wind Speed", value: `${current.wind_speed_10m} mph` },
            { name: "Description", value: CODES[current.weather_code] ?? "Unknown" }
          )
          .setImage(images[0] ?? null)
          .setFooter({ text: "Weather data by Open-Meteo.com" }),
      ],
    });
  },
};
